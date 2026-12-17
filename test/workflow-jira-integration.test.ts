import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import adminHandler from '../api/admin';
import {
  clearJiraMemoryStoresForTest,
  consumeJiraAdminOAuthState,
  createJiraAdminOAuthState,
  createJiraIssueForWorkRequest,
  disconnectJiraAdmin,
  exchangeJiraAuthCode,
  getJiraAdminConnectionState,
  listJiraSyncEvents,
  processJiraWebhookPayload,
  reconcileLinkedJiraIssues,
  saveJiraAdminConnection,
  verifyJiraWebhookSignature,
} from '../api/_lib/workflow/jiraOfficial';
import {
  addWorkRequestAttachment,
  addWorkRequestComment,
  checkOverdueWorkRequests,
  clearWorkflowMemoryStoresForTest,
  createWorkRequest,
  getWorkRequestAttachmentForDownload,
  getWorkRequestDetail,
  listWorkflowNotifications,
  listWorkRequests,
  transitionWorkRequest,
} from '../api/_lib/workflow/workflowEngine';

async function runTest(name: string, fn: () => Promise<void> | void) {
  await fn();
  console.log(`PASS: ${name}`);
}

process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY =
  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY || 'workflow-jira-test-key-32-chars!!';
process.env.JIRA_CLIENT_ID = 'jira-test-client-id';
process.env.JIRA_CLIENT_SECRET = 'jira-test-client-secret';
process.env.JIRA_REDIRECT_URI = 'https://profit-max-admin.vercel.app/api/admin/jira-callback';
process.env.JIRA_WEBHOOK_SECRET = 'jira-webhook-test-secret';

function jsonRes(body: any, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function main() {
  await runTest('Customer work request creation, tenant isolation, and attachments', async () => {
    clearWorkflowMemoryStoresForTest();
    clearJiraMemoryStoresForTest();

    const c1 = await createWorkRequest({
      tenantId: 'tenant-alpha',
      userId: 'user-a1',
      title: 'Configure Regional Pipeline Attribution',
      description: 'Need state-level lead attribution connected to Q4 pipeline.',
      category: 'CRM & Pipeline Analytics',
      priority: 'HIGH',
      dueDate: '2026-12-31',
    });
    assert.equal(c1.ok, true);
    if (!c1.ok) return;

    // Tenant A sees its request; Tenant B sees 0
    const listA = await listWorkRequests({ tenantId: 'tenant-alpha' });
    const listB = await listWorkRequests({ tenantId: 'tenant-beta' });
    assert.equal(listA.length, 1);
    assert.equal(listB.length, 0);

    // Cross-tenant detail & attachment isolation
    const crossDetail = await getWorkRequestDetail({
      id: c1.request.id,
      actorScope: 'CUSTOMER',
      tenantId: 'tenant-beta',
    });
    assert.equal(crossDetail, null);

    const attRes = await addWorkRequestAttachment({
      workRequestId: c1.request.id,
      actorScope: 'CUSTOMER',
      actorUserId: 'user-a1',
      tenantId: 'tenant-alpha',
      filename: 'requirements.txt',
      mimeType: 'text/plain',
      contentBase64: Buffer.from('Sample requirement doc').toString('base64'),
    });
    assert.equal(attRes.ok, true);
    if (attRes.ok) {
      const deniedAtt = await getWorkRequestAttachmentForDownload({
        attachmentId: attRes.attachment.id,
        actorScope: 'CUSTOMER',
        tenantId: 'tenant-beta',
      });
      assert.equal(deniedAtt, null);

      const allowedAtt = await getWorkRequestAttachmentForDownload({
        attachmentId: attRes.attachment.id,
        actorScope: 'CUSTOMER',
        tenantId: 'tenant-alpha',
      });
      assert.ok(allowedAtt && allowedAtt.filename === 'requirements.txt');
    }

    // Unsupported MIME rejected
    const badMime = await addWorkRequestAttachment({
      workRequestId: c1.request.id,
      actorScope: 'CUSTOMER',
      actorUserId: 'user-a1',
      tenantId: 'tenant-alpha',
      filename: 'malware.exe',
      mimeType: 'application/x-msdownload',
      contentBase64: Buffer.from('MZ').toString('base64'),
    });
    assert.equal(badMime.ok, false);
  });

  await runTest('Admin review, clarification, rejection, reopen, and transition permissions', async () => {
    const reqs = await listWorkRequests({});
    const reqId = reqs[0].id;

    // Customer cannot approve their own request
    const illegalCustomerApprove = await transitionWorkRequest({
      id: reqId,
      toStatus: 'APPROVED',
      actorScope: 'CUSTOMER',
      actorUserId: 'user-a1',
      actorRole: 'CUSTOMER',
      tenantId: 'tenant-alpha',
    });
    assert.equal(illegalCustomerApprove.ok, false);

    // Admin requests clarification (requires reason)
    const noReason = await transitionWorkRequest({
      id: reqId,
      toStatus: 'MORE_INFO_REQUIRED',
      actorScope: 'ADMIN',
      actorUserId: 'admin-1',
      actorRole: 'SUPER_ADMIN',
    });
    assert.equal(noReason.ok, false);

    const askInfo = await transitionWorkRequest({
      id: reqId,
      toStatus: 'MORE_INFO_REQUIRED',
      actorScope: 'ADMIN',
      actorUserId: 'admin-1',
      actorRole: 'SUPER_ADMIN',
      reason: 'Please specify target CRM fields.',
    });
    assert.equal(askInfo.ok, true);

    // Customer responds -> UNDER_ADMIN_REVIEW
    const backToReview = await transitionWorkRequest({
      id: reqId,
      toStatus: 'UNDER_ADMIN_REVIEW',
      actorScope: 'CUSTOMER',
      actorUserId: 'user-a1',
      actorRole: 'CUSTOMER',
      tenantId: 'tenant-alpha',
    });
    assert.equal(backToReview.ok, true);

    // Admin rejects then reopens
    const rejected = await transitionWorkRequest({
      id: reqId,
      toStatus: 'REJECTED',
      actorScope: 'ADMIN',
      actorUserId: 'admin-1',
      actorRole: 'SUPER_ADMIN',
      reason: 'Out of Q4 scope',
    });
    assert.equal(rejected.ok, true);

    const reopened = await transitionWorkRequest({
      id: reqId,
      toStatus: 'UNDER_ADMIN_REVIEW',
      actorScope: 'ADMIN',
      actorUserId: 'admin-1',
      actorRole: 'SUPER_ADMIN',
      reason: 'Reopened after scope agreement',
    });
    assert.equal(reopened.ok, true);
  });

  await runTest('Official Jira Admin OAuth, issue creation, duplicate prevention & webhook sync', async () => {
    const state = await createJiraAdminOAuthState('admin-1');
    const wrongAdmin = await consumeJiraAdminOAuthState(state, 'other-admin');
    assert.equal(wrongAdmin.valid, false);

    const state2 = await createJiraAdminOAuthState('admin-1');
    const okState = await consumeJiraAdminOAuthState(state2, 'admin-1');
    assert.equal(okState.valid, true);

    const ex = await exchangeJiraAuthCode('auth-code-123', async (input) => {
      const url = String(input);
      if (url.includes('/oauth/token') && !url.includes('accessible-resources')) {
        return jsonRes({ access_token: 'jira-access-1', refresh_token: 'jira-refresh-1', expires_in: 3600 });
      }
      return jsonRes([{ id: 'cloud-1', name: 'ProfitMachines Official', url: 'https://profitmachines.atlassian.net' }]);
    });
    assert.equal(ex.ok, true);
    if (!ex.ok) return;

    await saveJiraAdminConnection({
      adminUserId: 'admin-1',
      tokens: ex.tokens,
      cloudId: ex.site?.id,
      siteName: ex.site?.name,
      siteUrl: ex.site?.url,
      selectedProjectKey: 'PM',
      selectedProjectName: 'ProfitMachines Delivery',
      selectedIssueTypeId: '10001',
      selectedIssueTypeName: 'Task',
      connectionStatus: 'CONNECTED',
    });

    const st = await getJiraAdminConnectionState();
    assert.equal(st.connectionStatus, 'CONNECTED');
    assert.ok(st.encryptedTokens && !st.encryptedTokens.includes('jira-access-1'));

    const reqs = await listWorkRequests({});
    const reqId = reqs[0].id;
    await transitionWorkRequest({
      id: reqId,
      toStatus: 'APPROVED',
      actorScope: 'ADMIN',
      actorUserId: 'admin-1',
      actorRole: 'SUPER_ADMIN',
    });

    let createCalls = 0;
    const jiraFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith('/rest/api/3/issue')) {
        createCalls++;
        return jsonRes({ id: '10500', key: 'PM-42' }, 201);
      }
      if (url.includes('/rest/api/3/issue/PM-42')) {
        return jsonRes({ fields: { status: { name: 'In Progress' } } });
      }
      return jsonRes({});
    };

    const created1 = await createJiraIssueForWorkRequest({
      workRequestId: reqId,
      adminUserId: 'admin-1',
      fetchImpl: jiraFetch,
    });
    assert.equal(created1.ok, true);
    if (created1.ok) assert.equal(created1.jiraIssueKey, 'PM-42');

    // Second call must prevent duplicate Jira issue creation
    const created2 = await createJiraIssueForWorkRequest({
      workRequestId: reqId,
      adminUserId: 'admin-1',
      fetchImpl: jiraFetch,
    });
    assert.equal(created2.ok, true);
    if (created2.ok) assert.equal(created2.alreadyExisted, true);
    assert.equal(createCalls, 1);

    // Webhook signature verification
    const rawWebhook = JSON.stringify({
      webhookEvent: 'jira:issue_updated',
      timestamp: 1700000001,
      issue: { key: 'PM-42', fields: { status: { name: 'Done' } } },
      comment: { id: 'c-pub-1', jsdPublic: true, body: 'Work is ready for your review.', author: { displayName: 'PM Eng' } },
    });
    const validSig = 'sha256=' + crypto.createHmac('sha256', process.env.JIRA_WEBHOOK_SECRET!).update(rawWebhook).digest('hex');
    assert.equal(verifyJiraWebhookSignature(rawWebhook, validSig), true);
    assert.equal(verifyJiraWebhookSignature(rawWebhook, 'sha256=deadbeef'), false);

    // Process webhook: Done maps to UNDER_REVIEW (never COMPLETED!)
    const wh1 = await processJiraWebhookPayload({ payload: JSON.parse(rawWebhook) });
    assert.equal(wh1.ok, true);

    const detailAfterDone = await getWorkRequestDetail({ id: reqId, actorScope: 'CUSTOMER', tenantId: 'tenant-alpha' });
    assert.equal(detailAfterDone?.request.status, 'UNDER_REVIEW');
    // Customer must NOT see internal Jira key
    assert.equal(detailAfterDone?.request.jiraIssueKey, null);
    assert.equal(detailAfterDone?.comments.length, 1);

    // Duplicate webhook skipped
    const whDup = await processJiraWebhookPayload({ payload: JSON.parse(rawWebhook) });
    assert.equal(whDup.skipped, true);

    // Internal/private Jira comment must NOT be visible to Customer
    await processJiraWebhookPayload({
      payload: {
        webhookEvent: 'comment_created',
        timestamp: 1700000002,
        issue: { key: 'PM-42' },
        comment: { id: 'c-priv-1', jsdPublic: false, body: 'Internal engineering note', author: { displayName: 'PM Eng' } },
      },
    });
    const customerDetail = await getWorkRequestDetail({ id: reqId, actorScope: 'CUSTOMER', tenantId: 'tenant-alpha' });
    assert.equal(customerDetail?.comments.length, 1);

    // Admin adds internal comment -> invisible to customer, visible to admin
    await addWorkRequestComment({
      workRequestId: reqId,
      actorScope: 'ADMIN',
      actorUserId: 'admin-1',
      actorRole: 'SUPER_ADMIN',
      body: 'Internal QA checklist',
      visibility: 'INTERNAL_ONLY',
    });
    const custCheck = await getWorkRequestDetail({ id: reqId, actorScope: 'CUSTOMER', tenantId: 'tenant-alpha' });
    const adminCheck = await getWorkRequestDetail({ id: reqId, actorScope: 'ADMIN' });
    assert.equal(custCheck?.comments.length, 1);
    assert.equal(adminCheck?.comments.length, 2);

    // Admin approves final completion
    const completed = await transitionWorkRequest({
      id: reqId,
      toStatus: 'COMPLETED',
      actorScope: 'ADMIN',
      actorUserId: 'admin-1',
      actorRole: 'SUPER_ADMIN',
      reason: 'Verified by Admin',
    });
    assert.equal(completed.ok, true);
    assert.equal(completed.ok && completed.request.status, 'COMPLETED');

    // Notifications deduplicated & present
    const custNotifs = await listWorkflowNotifications({ recipientScope: 'CUSTOMER', tenantId: 'tenant-alpha' });
    assert.ok(custNotifs.length >= 2);

    const syncEvents = await listJiraSyncEvents();
    assert.ok(syncEvents.length >= 2);

    // Reconcile & Overdue check run cleanly
    const rec = await reconcileLinkedJiraIssues({ requests: await listWorkRequests({}), fetchImpl: jiraFetch });
    assert.equal(rec.errors.length, 0);
    await checkOverdueWorkRequests();

    await disconnectJiraAdmin('admin-1');
    const afterDisc = await getJiraAdminConnectionState();
    assert.equal(afterDisc.connectionStatus, 'DISCONNECTED');
    assert.equal(afterDisc.encryptedTokens, null);
  });

  await runTest('Jira webhook raw-body X-Hub-Signature verification (valid pretty JSON, invalid, missing, modified)', async () => {
    const invokeWebhook = async (rawBytes: Buffer, sigHeader?: string) => {
      const stream = Readable.from([rawBytes]) as any;
      stream.method = 'POST';
      stream.url = '/api/admin/jira-webhook';
      stream.query = { route: 'jira-webhook' };
      stream.headers = {
        'content-type': 'application/json',
        ...(sigHeader !== undefined ? { 'x-hub-signature': sigHeader } : {}),
      };
      let statusCode = 200;
      let jsonBody: any = null;
      const res: any = {
        setHeader() {},
        status(code: number) {
          statusCode = code;
          return res;
        },
        json(data: any) {
          jsonBody = data;
          return res;
        },
        end() {
          return res;
        },
      };
      await adminHandler(stream, res);
      return { statusCode, jsonBody };
    };

    // Pretty-printed JSON with extra whitespace (JSON.stringify would alter bytes)
    const prettyRaw = Buffer.from(
      '{\n  "webhookEvent": "jira:issue_updated",\n  "issue": {\n    "key": "PM-UNLINKED",\n    "fields": { "status": { "name": "In Progress" } }\n  }\n}',
      'utf8'
    );
    const validSig =
      'sha256=' + crypto.createHmac('sha256', process.env.JIRA_WEBHOOK_SECRET!).update(prettyRaw).digest('hex');

    // 1. Valid signature over exact raw bytes
    const rValid = await invokeWebhook(prettyRaw, validSig);
    assert.equal(rValid.statusCode, 202); // Passes signature check, reaches unlinked_issue check
    assert.equal(rValid.jsonBody?.action, 'unlinked_issue');

    // 2. Invalid signature
    const rInvalid = await invokeWebhook(prettyRaw, 'sha256=' + '0'.repeat(64));
    assert.equal(rInvalid.statusCode, 401);

    // 3. Missing signature
    const rMissing = await invokeWebhook(prettyRaw);
    assert.equal(rMissing.statusCode, 401);

    // 4. Modified body with original valid signature
    const modifiedRaw = Buffer.from(prettyRaw.toString('utf8').replace('PM-UNLINKED', 'PM-TAMPERED'), 'utf8');
    const rModified = await invokeWebhook(modifiedRaw, validSig);
    assert.equal(rModified.statusCode, 401);
  });

  console.log('\nAll Workflow & Official Jira Integration tests passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
