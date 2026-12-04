import type { VercelRequest, VercelResponse } from '@vercel/node';
import { v4 as uuidv4 } from 'uuid';
import { authenticateRequest } from './_lib/auth-middleware.js';
import { validateCsrf } from './_lib/cookies.js';
import { checkRateLimit } from './_lib/rate-limiter.js';
import {
  getSupabaseAdminConfig,
  sbInsert,
  sbSelect,
  sbUpdate,
  writeAdminAuditLog,
} from './_lib/supabase-admin.js';
import {
  validateDocumentMetadata,
  verifyFileSignature,
} from './_lib/document-validation.js';
import { recordActivityEvent } from './_lib/activity-logger.js';

const BUCKET = 'user-documents';
const ALLOWED_RESOURCE_TYPES = new Set(['tool', 'model', 'dashboard']);

async function resolvePlatformUser(userId: string): Promise<{ id: string; account_status: string } | null> {
  const res = await sbSelect<Array<{ id: string; account_status: string }>>(
    'platform_users',
    `?user_id=eq.${encodeURIComponent(userId)}&select=id,account_status&limit=1`
  );
  if (!res.ok || !res.data || res.data.length === 0) return null;
  return res.data[0];
}

async function storageRequest(
  cfg: { url: string; serviceKey: string },
  path: string,
  init: RequestInit
): Promise<Response> {
  const headers = new Headers(init.headers || {});
  headers.set('apikey', cfg.serviceKey);
  headers.set('Authorization', `Bearer ${cfg.serviceKey}`);
  return fetch(`${cfg.url}/storage/v1${path}`, { ...init, headers });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const auth = await authenticateRequest(req);
  if ('error' in auth) {
    return res.status(auth.status).json({ error: auth.error, code: auth.code });
  }

  const cfg = getSupabaseAdminConfig();
  if (!cfg) {
    return res.status(503).json({
      error: 'Document storage backend is not configured.',
      code: 'SUPABASE_NOT_CONFIGURED',
    });
  }

  const platformUser = await resolvePlatformUser(auth.context.userId);
  if (!platformUser) {
    return res.status(403).json({
      error: 'Authenticated user record not found in platform directory.',
      code: 'USER_RECORD_MISSING',
    });
  }
  if (platformUser.account_status !== 'Active') {
    return res.status(403).json({
      error: 'Account is not active.',
      code: 'ACCOUNT_INACTIVE',
    });
  }

  const ownerUuid = platformUser.id;

  if (req.method === 'GET') {
    const action = String(req.query.action || 'list').trim();

    if (action === 'download') {
      const docId = String(req.query.id || '').trim();
      if (!docId) return res.status(400).json({ error: 'Document id is required.' });

      const docRes = await sbSelect<any[]>(
        'user_documents',
        `?id=eq.${encodeURIComponent(docId)}&user_id=eq.${encodeURIComponent(ownerUuid)}&upload_status=neq.deleted&limit=1`
      );
      if (!docRes.ok || !docRes.data || docRes.data.length === 0) {
        return res.status(404).json({ error: 'Document not found or access denied.' });
      }
      const doc = docRes.data[0];

      const signRes = await storageRequest(
        cfg,
        `/object/sign/${BUCKET}/${doc.storage_path}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ expiresIn: 60 }),
        }
      );
      const signJson = await signRes.json().catch(() => ({}));
      if (!signRes.ok || !signJson.signedURL) {
        return res.status(500).json({ error: 'Failed to generate private download link.' });
      }

      const signedUrl = signJson.signedURL.startsWith('http')
        ? signJson.signedURL
        : `${cfg.url}/storage/v1${signJson.signedURL}`;

      return res.status(200).json({
        signedUrl,
        filename: doc.original_filename,
        expiresInSeconds: 60,
      });
    }

    const resourceType = String(req.query.resourceType || '').trim();
    const resourceId = String(req.query.resourceId || '').trim();

    const filters = [
      `user_id=eq.${encodeURIComponent(ownerUuid)}`,
      `upload_status=neq.deleted`,
    ];
    if (resourceType && ALLOWED_RESOURCE_TYPES.has(resourceType)) {
      filters.push(`resource_type=eq.${encodeURIComponent(resourceType)}`);
    }
    if (resourceId) {
      filters.push(`resource_id=eq.${encodeURIComponent(resourceId)}`);
    }

    const listRes = await sbSelect<any[]>(
      'user_documents',
      `?select=id,resource_type,resource_id,resource_name,original_filename,mime_type,file_extension,file_size_bytes,upload_status,processing_status,created_at&${filters.join('&')}&order=created_at.desc&limit=100`
    );

    if (!listRes.ok) {
      return res.status(listRes.status).json({ error: listRes.error || 'Failed to load documents.' });
    }

    return res.status(200).json({
      documents: listRes.data || [],
    });
  }

  // CSRF check for all mutating requests
  if (!validateCsrf(req)) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token.', code: 'CSRF_INVALID' });
  }

  if (req.method === 'POST') {
    const rl = await checkRateLimit(`doc_upload:${ownerUuid}`, 30, 60);
    if (!rl.allowed) {
      return res.status(429).json({
        error: 'Upload rate limit exceeded. Please wait a minute before uploading more files.',
        code: 'RATE_LIMITED',
      });
    }

    const body = req.body || {};
    const action = String(body.action || '').trim();

    if (action === 'create-upload-url') {
      const resourceType = String(body.resourceType || '').trim();
      const resourceId = String(body.resourceId || '').trim().replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 100);
      const resourceName = String(body.resourceName || resourceId).trim().slice(0, 200);
      const filename = String(body.filename || '');
      const mimeType = String(body.mimeType || '');
      const fileSizeBytes = Number(body.fileSizeBytes || 0);

      if (!ALLOWED_RESOURCE_TYPES.has(resourceType) || !resourceId) {
        return res.status(400).json({ error: 'Valid resourceType and resourceId are required.' });
      }

      const validation = validateDocumentMetadata({ filename, mimeType, fileSizeBytes });
      if ('error' in validation) {
        return res.status(400).json({ error: validation.error });
      }

      const objectId = uuidv4();
      const storagePath = `${ownerUuid}/${resourceType}/${resourceId}/${objectId}-${validation.sanitizedName}`;

      const insertRes = await sbInsert<any[]>('user_documents', {
        user_id: ownerUuid,
        resource_type: resourceType,
        resource_id: resourceId,
        resource_name: resourceName,
        original_filename: validation.sanitizedName,
        storage_bucket: BUCKET,
        storage_path: storagePath,
        mime_type: mimeType || 'application/octet-stream',
        file_extension: validation.extension,
        file_size_bytes: fileSizeBytes,
        upload_status: 'pending',
        processing_status: 'pending_future_phase',
      });

      if (!insertRes.ok || !insertRes.data || insertRes.data.length === 0) {
        return res.status(insertRes.status || 500).json({
          error: insertRes.error || 'Failed to register document metadata.',
        });
      }

      const doc = insertRes.data[0];
      const signUpRes = await storageRequest(
        cfg,
        `/object/upload/sign/${BUCKET}/${storagePath}`,
        { method: 'POST' }
      );
      const signUpJson = await signUpRes.json().catch(() => ({}));

      if (!signUpRes.ok || !signUpJson.url) {
        await sbUpdate('user_documents', `?id=eq.${encodeURIComponent(doc.id)}`, {
          upload_status: 'failed',
        });
        return res.status(500).json({
          error: signUpJson.message || 'Failed to initialize private upload URL.',
        });
      }

      const signedUploadUrl = signUpJson.url.startsWith('http')
        ? signUpJson.url
        : `${cfg.url}/storage/v1${signUpJson.url}`;

      return res.status(200).json({
        documentId: doc.id,
        signedUploadUrl,
        token: signUpJson.token || null,
        storagePath,
      });
    }

    if (action === 'confirm-upload') {
      const documentId = String(body.documentId || '').trim();
      if (!documentId) return res.status(400).json({ error: 'documentId is required.' });

      const docRes = await sbSelect<any[]>(
        'user_documents',
        `?id=eq.${encodeURIComponent(documentId)}&user_id=eq.${encodeURIComponent(ownerUuid)}&limit=1`
      );
      if (!docRes.ok || !docRes.data || docRes.data.length === 0) {
        return res.status(404).json({ error: 'Document record not found.' });
      }
      const doc = docRes.data[0];

      // Verify actual file header signature from private storage
      const headRes = await storageRequest(
        cfg,
        `/object/${BUCKET}/${doc.storage_path}`,
        {
          method: 'GET',
          headers: { Range: 'bytes=0-63' },
        }
      );

      if (!headRes.ok) {
        await sbUpdate('user_documents', `?id=eq.${encodeURIComponent(doc.id)}`, {
          upload_status: 'failed',
        });
        return res.status(400).json({ error: 'Uploaded file could not be verified in private storage.' });
      }

      const headerBytes = new Uint8Array(await headRes.arrayBuffer());
      if (!verifyFileSignature(doc.file_extension, headerBytes)) {
        await storageRequest(cfg, `/object/${BUCKET}/${doc.storage_path}`, { method: 'DELETE' }).catch(() => {});
        await sbUpdate('user_documents', `?id=eq.${encodeURIComponent(doc.id)}`, {
          upload_status: 'failed',
        });
        return res.status(400).json({
          error: `File signature verification failed for .${doc.file_extension}. Corrupted or mismatched file rejected.`,
        });
      }

      const upRes = await sbUpdate<any[]>(
        'user_documents',
        `?id=eq.${encodeURIComponent(doc.id)}`,
        { upload_status: 'uploaded' }
      );

      await writeAdminAuditLog({
        eventName: 'USER_DOCUMENT_UPLOADED',
        actorUserId: auth.context.userId,
        targetType: 'user_documents',
        targetId: doc.id,
        result: 'SUCCESS',
        metadata: {
          resourceType: doc.resource_type,
          resourceId: doc.resource_id,
          extension: doc.file_extension,
          fileSizeBytes: doc.file_size_bytes,
        },
      });

      await recordActivityEvent({
        tabName: 'User_Activity_Logs',
        eventType: 'document_uploaded',
        actorId: auth.context.userId,
        actorType: 'USER',
        targetEntity: doc.resource_type,
        targetRecordId: doc.id,
        applicationId: doc.resource_id,
        outcome: 'SUCCESS',
        row: [
          `DOC-${Date.now()}`,
          auth.context.userId,
          'DOCUMENT_UPLOAD',
          'UPLOAD_BUSINESS_DOCUMENT',
          doc.resource_name,
          doc.resource_id,
          new Date().toISOString(),
          'SUCCESS',
          '',
        ],
      }).catch(() => {});

      return res.status(200).json({
        success: true,
        document: upRes.data?.[0] || { ...doc, upload_status: 'uploaded' },
      });
    }

    return res.status(400).json({ error: `Unsupported action: ${action}` });
  }

  if (req.method === 'DELETE') {
    const docId = String(req.query.id || '').trim();
    if (!docId) return res.status(400).json({ error: 'Document id is required.' });

    const docRes = await sbSelect<any[]>(
      'user_documents',
      `?id=eq.${encodeURIComponent(docId)}&user_id=eq.${encodeURIComponent(ownerUuid)}&upload_status=neq.deleted&limit=1`
    );
    if (!docRes.ok || !docRes.data || docRes.data.length === 0) {
      return res.status(404).json({ error: 'Document not found or access denied.' });
    }
    const doc = docRes.data[0];

    await storageRequest(cfg, `/object/${BUCKET}/${doc.storage_path}`, { method: 'DELETE' }).catch(() => {});
    await sbUpdate('user_documents', `?id=eq.${encodeURIComponent(doc.id)}`, {
      upload_status: 'deleted',
    });

    await writeAdminAuditLog({
      eventName: 'USER_DOCUMENT_DELETED',
      actorUserId: auth.context.userId,
      targetType: 'user_documents',
      targetId: doc.id,
      result: 'SUCCESS',
      metadata: { resourceType: doc.resource_type, resourceId: doc.resource_id },
    });

    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
