import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  Trash2,
  UploadCloud,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export type DocumentResourceType = 'tool' | 'model' | 'dashboard';
export type InputMode = 'manual' | 'document';

interface UploadedDocumentRow {
  id: string;
  resource_type: DocumentResourceType;
  resource_id: string;
  resource_name: string;
  original_filename: string;
  mime_type: string;
  file_extension: string;
  file_size_bytes: number;
  upload_status: string;
  processing_status: string;
  created_at: string;
}

interface UploadQueueItem {
  localId: string;
  filename: string;
  sizeBytes: number;
  progress: number;
  stage: 'validating' | 'uploading' | 'verifying' | 'uploaded' | 'error';
  error?: string;
}

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTS = new Set(['pdf', 'xlsx', 'csv', 'docx', 'png', 'jpg', 'jpeg']);

function getCsrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('pm_csrf_token='));
  if (!match) return null;
  return decodeURIComponent(match.slice('pm_csrf_token='.length).trim()) || null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AuthRequiredGate({
  resourceName,
  appIntent,
  itemId,
}: {
  resourceName: string;
  appIntent?: 'tools' | 'analytics';
  itemId?: string;
}) {
  const location = useLocation();
  const signInHref = appIntent
    ? `/sign-in?app=${appIntent}${itemId ? `&item=${encodeURIComponent(itemId)}` : ''}`
    : `/sign-in?redirect=${encodeURIComponent(`${location.pathname}${location.hash || ''}`)}`;
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-2.5">
      <Lock className="w-5 h-5 text-[#2563EB] mx-auto" />
      <div className="text-xs sm:text-sm font-bold text-[#020617]">
        Sign in required to access {resourceName}
      </div>
      <p className="text-xs text-slate-600 max-w-md mx-auto">
        Both Manual Input calculations and private Business Document uploads require an authenticated ProfitMachines account with assigned application access.
      </p>
      <Link
        to={signInHref}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700"
      >
        Sign In to Continue
      </Link>
    </div>
  );
}

export function InputModeToggle({
  mode,
  onChange,
  compact = false,
}: {
  mode: InputMode;
  onChange: (next: InputMode) => void;
  compact?: boolean;
}) {
  return (
    <div className={`inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 ${compact ? 'text-[11px]' : 'text-xs'}`}>
      <button
        type="button"
        onClick={() => onChange('manual')}
        className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
          mode === 'manual' ? 'bg-white text-[#020617] shadow-2xs' : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        Manual Input
      </button>
      <button
        type="button"
        onClick={() => onChange('document')}
        className={`px-3 py-1.5 rounded-lg font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
          mode === 'document' ? 'bg-[#2563EB] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <UploadCloud className="w-3.5 h-3.5" />
        Upload Business Documents
      </button>
    </div>
  );
}

export default function ResourceDocumentUpload({
  resourceType,
  resourceId,
  resourceName,
  showAllUserDocuments = false,
}: {
  resourceType: DocumentResourceType;
  resourceId: string;
  resourceName: string;
  showAllUserDocuments?: boolean;
}) {
  const { isAuthenticated } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [documents, setDocuments] = useState<UploadedDocumentRow[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fetchDocuments = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingList(true);
    try {
      const qs = showAllUserDocuments
        ? ''
        : `?resourceType=${encodeURIComponent(resourceType)}&resourceId=${encodeURIComponent(resourceId)}`;
      const res = await fetch(`/api/documents${qs}`, { credentials: 'include' });
      const json = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(json.documents)) {
        setDocuments(json.documents);
      }
    } catch {
      // Non-fatal list error
    } finally {
      setLoadingList(false);
    }
  }, [isAuthenticated, resourceType, resourceId, showAllUserDocuments]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const uploadSingleFile = async (file: File) => {
    const localId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const ext = (file.name.split('.').pop() || '').toLowerCase();

    const updateItem = (patch: Partial<UploadQueueItem>) => {
      setQueue((prev) => prev.map((q) => (q.localId === localId ? { ...q, ...patch } : q)));
    };

    setQueue((prev) => [
      { localId, filename: file.name, sizeBytes: file.size, progress: 10, stage: 'validating' },
      ...prev,
    ]);

    if (!ALLOWED_EXTS.has(ext)) {
      updateItem({
        stage: 'error',
        progress: 0,
        error: `Unsupported format (.${ext || 'unknown'}). Allowed: PDF, XLSX, CSV, DOCX, PNG, JPG.`,
      });
      return;
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      updateItem({
        stage: 'error',
        progress: 0,
        error: file.size <= 0 ? 'File is empty.' : 'File exceeds the 10 MB maximum size limit.',
      });
      return;
    }

    const csrfToken = getCsrfToken();
    if (!csrfToken) {
      updateItem({ stage: 'error', progress: 0, error: 'Session security token missing. Please sign in again.' });
      return;
    }

    try {
      updateItem({ stage: 'uploading', progress: 25 });
      const initRes = await fetch('/api/documents', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          action: 'create-upload-url',
          resourceType,
          resourceId,
          resourceName,
          filename: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSizeBytes: file.size,
        }),
      });
      const initJson = await initRes.json().catch(() => ({}));
      if (!initRes.ok || !initJson.signedUploadUrl || !initJson.documentId) {
        throw new Error(initJson.error || 'Failed to authorize upload.');
      }

      updateItem({ progress: 55 });
      const putRes = await fetch(initJson.signedUploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
        },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error('Failed to upload file to private storage.');
      }

      updateItem({ stage: 'verifying', progress: 85 });
      const confirmRes = await fetch('/api/documents', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          action: 'confirm-upload',
          documentId: initJson.documentId,
        }),
      });
      const confirmJson = await confirmRes.json().catch(() => ({}));
      if (!confirmRes.ok) {
        throw new Error(confirmJson.error || 'File signature verification failed.');
      }

      updateItem({ stage: 'uploaded', progress: 100 });
      fetchDocuments();
    } catch (err: any) {
      updateItem({
        stage: 'error',
        progress: 0,
        error: err?.message || 'Upload failed.',
      });
    }
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorBanner(null);
    Array.from(fileList).forEach((file) => {
      uploadSingleFile(file);
    });
  };

  const handleDownload = async (doc: UploadedDocumentRow) => {
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/documents?action=download&id=${encodeURIComponent(doc.id)}`, {
        credentials: 'include',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.signedUrl) {
        throw new Error(json.error || 'Unable to generate download URL.');
      }
      window.open(json.signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      setErrorBanner(err?.message || 'Download failed.');
    }
  };

  const handleDelete = async (doc: UploadedDocumentRow) => {
    const csrfToken = getCsrfToken();
    if (!csrfToken) {
      setErrorBanner('Session security token missing. Please sign in again.');
      return;
    }
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/documents?id=${encodeURIComponent(doc.id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'X-CSRF-Token': csrfToken },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to delete document.');
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    } catch (err: any) {
      setErrorBanner(err?.message || 'Delete failed.');
    }
  };

  if (!isAuthenticated) {
    return <AuthRequiredGate resourceName={resourceName} />;
  }

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900 flex items-start gap-2">
        <FileText className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
        <span>
          Document upload is available. Automatic data extraction and calculation from uploaded documents will be introduced in a future update.
        </span>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-colors ${
          isDragging ? 'border-[#2563EB] bg-blue-50/60' : 'border-slate-300 bg-slate-50/60 hover:border-[#2563EB]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.xlsx,.csv,.docx,.png,.jpg,.jpeg"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <UploadCloud className="w-6 h-6 text-[#2563EB] mx-auto mb-1.5" />
        <div className="text-xs font-bold text-[#020617]">
          Drag &amp; drop business documents here, or <span className="text-[#2563EB] underline">browse files</span>
        </div>
        <div className="text-[11px] text-slate-500 mt-1">
          Accepted formats: PDF, XLSX, CSV, DOCX, PNG, JPG · Max 10 MB per file · Multiple files supported
        </div>
      </div>

      {errorBanner && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Active Upload Queue */}
      {queue.length > 0 && (
        <div className="space-y-1.5">
          {queue.slice(0, 5).map((item) => (
            <div key={item.localId} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#020617] truncate">
                  {item.filename} ({formatBytes(item.sizeBytes)})
                </span>
                <span className={`text-[11px] font-semibold ${
                  item.stage === 'uploaded' ? 'text-emerald-700' : item.stage === 'error' ? 'text-red-600' : 'text-[#2563EB]'
                }`}>
                  {item.stage === 'validating' && 'Validating...'}
                  {item.stage === 'uploading' && 'Uploading...'}
                  {item.stage === 'verifying' && 'Verifying signature...'}
                  {item.stage === 'uploaded' && 'Stored securely'}
                  {item.stage === 'error' && 'Failed'}
                </span>
              </div>
              {item.stage !== 'error' && item.stage !== 'uploaded' && (
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#2563EB] transition-all" style={{ width: `${item.progress}%` }} />
                </div>
              )}
              {item.error && <div className="text-[11px] text-red-600">{item.error}</div>}
            </div>
          ))}
        </div>
      )}

      {/* Uploaded Files List */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-[#020617]">
          <span>Uploaded Documents ({documents.length})</span>
          {loadingList && <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />}
        </div>
        {documents.length === 0 ? (
          <div className="px-4 py-5 text-center text-xs text-slate-400">
            No documents uploaded yet for {showAllUserDocuments ? 'your account' : resourceName}.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {documents.map((doc) => (
              <div key={doc.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-[#020617] truncate">{doc.original_filename}</div>
                  <div className="text-[11px] text-slate-500">
                    {doc.file_extension.toUpperCase()} · {formatBytes(doc.file_size_bytes)} ·{' '}
                    {showAllUserDocuments ? `${doc.resource_name} · ` : ''}
                    {new Date(doc.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                    <CheckCircle2 className="w-3 h-3" />
                    {doc.upload_status === 'uploaded' ? 'Stored' : doc.upload_status}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDownload(doc)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2563EB] hover:border-[#2563EB]"
                    title="Download (private signed link)"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(doc)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-300"
                    title="Delete document"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
