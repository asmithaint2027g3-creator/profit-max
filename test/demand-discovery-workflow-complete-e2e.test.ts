import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import customerHandler from '../api/_lib/customer-handlers/handler.js';
import {
  assignWorkflowTemplateToTenant,
  clearBusinessWorkflowMemoryForTest,
  getInstanceTaskEvidenceForDownload,
  getWorkflowInstanceDetail,
  getWorkflowTemplateDetail,
  seedDemandDiscoveryTemplate,
  syncWorkflowKpiSnapshots,
  updateInstanceTaskProgress,
  uploadInstanceTaskEvidence,
  verifyAndCompleteTask,
} from '../api/_lib/workflow/businessWorkflowEngine.js';
import {
  clearJiraMemoryStoresForTest,
  processJiraWebhookPayload,
  saveJiraAdminConnection,
  syncEligibleWorkflowTasksToJira,
} from '../api/_lib/workflow/jiraOfficial.js';
import { computeWorkflowKpiMetricsForTenant } from '../api/_lib/workflow/workflowKpiSync.js';
import {
  clearStandardModelMemoryForTest,
  upsertStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel.js';
import { CSRF_COOKIE_NAME } from '../api/_lib/cookies.js';

function createMockRes() {
  const headers: Record<string, string | string[]> = {};
  const state: { statusCode: number; body: any } = { statusCode: 200, body: null };
  const res: any = {
    setHeader(name: string, value: string | string[]) {
      headers[name.toLowerCase()] = value;
      return res;
    },
    getHeader(name: string) {
      return headers[name.toLowerCase()];
    },
    status(code: number) {
      state.statusCode = code;
      return res;
    },
    json(payload: any) {
      state.body = payload;
      return res;
    },
    end() {
      return res;
    },
  };
  return { res: res as VercelResponse, state };
}

async function run() {
  console.log('=== DEMAND DISCOVERY COMPLETE WORKFLOW E2E TEST ===');
  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY =
    process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
  clearBusinessWorkflowMemoryForTest();
  clearJiraMemoryStoresForTest();
  clearStandardModelMemoryForTest();

  // 1. Seed & verify demand_discovery_v1 completeness (5 stages, 9 worklists, 12 tasks, 5 KPIs, descriptions & routes)
  const seeded = await seedDemandDiscoveryTemplate('admin_dd_1');
  assert.equal(seeded.ok, true);
  if (!seeded.ok) return;
  assert.equal(seeded.template.status, 'PUBLISHED');

  const tplDetail = await getWorkflowTemplateDetail(seeded.template.id);
  assert.ok(tplDetail);
  assert.equal(tplDetail.stages.length, 5);
  assert.equal(tplDetail.worklists.length, 9);
  assert.equal(tplDetail.tasks.length, 12);
  assert.equal(tplDetail.template.targetKpisJson.length, 5);
  for (const tk of tplDetail.tasks) {
    assert.ok(tk.description && tk.description.includes('Objective:'), `Task ${tk.taskKey} must have description`);
    assert.ok(tk.linkedModuleRoute, `Task ${tk.taskKey} must have linkedModuleRoute`);
  }
  console.log('  ✓ 1. demand_discovery_v1 template verified (5 stages, 9 worklists, 12 tasks, 5 KPIs)');

  // 2. Admin assigns to isolated test tenant
  const assigned = await assignWorkflowTemplateToTenant({
    actorScope: 'ADMIN',
    adminUserId: 'admin_dd_1',
    templateId: seeded.template.id,
    tenantId: 'tenant_dd_complete',
  });
  assert.equal(assigned.ok, true);
  if (!assigned.ok) return;
  const instanceId = assigned.instance.id;

  // 3. Unauthenticated request rejected (401)
  {
    const unauthReq = {
      method: 'POST',
      query: { route: 'workflow-instance-task-evidence' },
      headers: { cookie: `${CSRF_COOKIE_NAME}=c1`, 'x-csrf-token': 'c1' },
      body: { taskId: 'x', filename: 'a.pdf', mimeType: 'application/pdf', contentBase64: 'QQ==' },
    } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await customerHandler(unauthReq, res);
    assert.equal(state.statusCode, 401);
  }

  // 4. Customer uploads actual evidence file, downloads it, and submits dd_upload_offering
  const detail1 = await getWorkflowInstanceDetail({
    instanceId,
    actorScope: 'CUSTOMER',
    tenantId: 'tenant_dd_complete',
  });
  assert.ok(detail1);
  const uploadTask = detail1.tasks.find((t) => t.taskKey === 'dd_upload_offering')!;
  assert.ok(uploadTask);

  // Reject invalid MIME type
  const badMime = await uploadInstanceTaskEvidence({
    taskId: uploadTask.id,
    actorScope: 'CUSTOMER',
    actorUserId: 'cust_u1',
    tenantId: 'tenant_dd_complete',
    filename: 'script.exe',
    mimeType: 'application/x-msdownload',
    contentBase64: Buffer.from('bad').toString('base64'),
  });
  assert.equal(badMime.ok, false);
  if (!badMime.ok) assert.equal(badMime.status, 400);

  // Reject cross-tenant evidence upload
  const crossTenantUp = await uploadInstanceTaskEvidence({
    taskId: uploadTask.id,
    actorScope: 'CUSTOMER',
    actorUserId: 'attacker_u',
    tenantId: 'attacker_tenant',
    filename: 'offering.csv',
    mimeType: 'text/csv',
    contentBase64: Buffer.from('Plan,Price\nPro,1000').toString('base64'),
  });
  assert.equal(crossTenantUp.ok, false);
  if (!crossTenantUp.ok) assert.equal(crossTenantUp.status, 404);

  // Valid upload + download
  const csvB64 = Buffer.from('Plan,Price\nEnterprise,50000\n', 'utf8').toString('base64');
  const validUp = await uploadInstanceTaskEvidence({
    taskId: uploadTask.id,
    actorScope: 'CUSTOMER',
    actorUserId: 'cust_u1',
    tenantId: 'tenant_dd_complete',
    filename: 'offering_pricing.csv',
    mimeType: 'text/csv',
    contentBase64: csvB64,
  });
  assert.equal(validUp.ok, true);
  if (!validUp.ok) return;

  const dlCustomer = await getInstanceTaskEvidenceForDownload({
    taskId: uploadTask.id,
    attachmentId: validUp.evidence.id,
    actorScope: 'CUSTOMER',
    tenantId: 'tenant_dd_complete',
  });
  assert.ok(dlCustomer && dlCustomer.contentBase64 === csvB64);

  const dlCrossTenant = await getInstanceTaskEvidenceForDownload({
    taskId: uploadTask.id,
    attachmentId: validUp.evidence.id,
    actorScope: 'CUSTOMER',
    tenantId: 'attacker_tenant',
  });
  assert.equal(dlCrossTenant, null);

  const subRes = await updateInstanceTaskProgress({
    taskId: uploadTask.id,
    actorScope: 'CUSTOMER',
    actorUserId: 'cust_u1',
    tenantId: 'tenant_dd_complete',
    action: 'SUBMIT',
    submissionPayload: { customerNote: 'Uploaded Q4 offering CSV' },
  });
  assert.equal(subRes.ok, true);
  console.log('  ✓ 2, 3 & 4. Customer evidence upload/download, validation, and cross-tenant isolation verified');

  // 5. Mocked Jira PROF sync + duplicate webhook idempotency + Done -> PENDING_ADMIN_VERIFICATION -> Admin verify
  await saveJiraAdminConnection({
    adminUserId: 'admin_dd_1',
    connectionStatus: 'CONNECTED',
    cloudId: 'cloud-dd-1',
    siteUrl: 'https://profitmachines.atlassian.net',
    siteName: 'ProfitMachines',
    selectedProjectKey: 'PROF',
    selectedProjectName: 'ProfitMachines',
    selectedIssueTypeId: '10001',
    selectedIssueTypeName: 'Task',
    tokens: { access_token: 'mock_tok', refresh_token: 'mock_ref', expiry_date: Date.now() + 3600_000 },
  });

  let jiraSeq = 500;
  const mockJiraFetch: any = async () =>
    new Response(JSON.stringify({ id: String(10000 + jiraSeq), key: `PROF-${++jiraSeq}` }), { status: 201 });

  const syncRes = await syncEligibleWorkflowTasksToJira({
    instanceId,
    adminUserId: 'admin_dd_1',
    fetchImpl: mockJiraFetch,
  });
  assert.ok(syncRes.synced.length >= 1);

  const dAfterSync = await getWorkflowInstanceDetail({
    instanceId,
    actorScope: 'ADMIN',
  });
  const valuePropTask = dAfterSync!.tasks.find((t) => t.taskKey === 'dd_define_value_prop')!;
  assert.ok(valuePropTask.jiraIssueKey && valuePropTask.jiraIssueKey.startsWith('PROF-'));

  // Customer view MUST still hide Jira issue key
  const dCustSafe = await getWorkflowInstanceDetail({
    instanceId,
    actorScope: 'CUSTOMER',
    tenantId: 'tenant_dd_complete',
  });
  const custVpTask = dCustSafe!.tasks.find((t) => t.taskKey === 'dd_define_value_prop')!;
  assert.equal(custVpTask.jiraIssueKey, null);

  // Webhook Done -> PENDING_ADMIN_VERIFICATION + duplicate event idempotency
  const webhookPayload = {
    webhookEvent: 'jira:issue_updated',
    issue: {
      id: valuePropTask.jiraIssueId,
      key: valuePropTask.jiraIssueKey,
      fields: { status: { name: 'Done' } },
    },
  };
  const wh1 = await processJiraWebhookPayload({
    payload: webhookPayload,
    idempotencyKey: 'wh_dd_1',
  });
  assert.equal(wh1.ok, true);
  const whDup = await processJiraWebhookPayload({
    payload: webhookPayload,
    idempotencyKey: 'wh_dd_1',
  });
  assert.equal(whDup.action, 'duplicate_skipped');

  const dBeforeAdminVerify = await getWorkflowInstanceDetail({ instanceId, actorScope: 'ADMIN' });
  assert.equal(
    dBeforeAdminVerify!.tasks.find((t) => t.taskKey === 'dd_define_value_prop')?.status,
    'PENDING_ADMIN_VERIFICATION'
  );

  const verified = await verifyAndCompleteTask({
    actorScope: 'ADMIN',
    taskId: valuePropTask.id,
    adminUserId: 'admin_dd_1',
  });
  assert.equal(verified.ok, true);
  console.log('  ✓ 5. Mocked Jira PROF sync, webhook idempotency, customer sanitization, and Admin verification verified');

  // 6. KPI synchronization & repeated refresh
  await upsertStandardEntities('tenant_dd_complete', [
    { entityType: 'leads', provider: 'hubspot', providerRecordId: 'l1', payload: { lead_status: 'SQL' } },
    { entityType: 'leads', provider: 'hubspot', providerRecordId: 'l2', payload: { lead_status: 'NEW' } },
    {
      entityType: 'opportunities',
      provider: 'hubspot',
      providerRecordId: 'o1',
      currency: 'USD',
      payload: { deal_value: 80000, closed_status: 'won' },
    },
  ]);
  const kpi = await computeWorkflowKpiMetricsForTenant({ tenantId: 'tenant_dd_complete' });
  await syncWorkflowKpiSnapshots({ instanceId, tenantId: 'tenant_dd_complete', metricValues: kpi.metricValues });
  const dAfterKpi = await getWorkflowInstanceDetail({
    instanceId,
    actorScope: 'CUSTOMER',
    tenantId: 'tenant_dd_complete',
  });
  assert.equal(dAfterKpi!.kpiSnapshots.find((s) => s.metricId === 'total_leads')?.currentValue, 2);
  assert.equal(dAfterKpi!.kpiSnapshots.find((s) => s.metricId === 'total_recognized_revenue')?.currentValue, 80000);
  console.log('  ✓ 6. KPI snapshots refreshed & persisted accurately');

  console.log('=== ALL DEMAND DISCOVERY COMPLETE E2E TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
