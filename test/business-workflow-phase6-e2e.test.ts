import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  assignWorkflowTemplateToTenant,
  clearBusinessWorkflowMemoryForTest,
  getWorkflowInstanceDetail,
  listWorkflowInstances,
  seedDemandDiscoveryTemplate,
  syncWorkflowKpiSnapshots,
  updateInstanceTaskProgress,
  verifyAndCompleteTask,
} from '../api/_lib/workflow/businessWorkflowEngine';
import {
  createJiraIssueForWorkflowTask,
  processJiraWebhookPayload,
  saveJiraAdminConnection,
  verifyJiraWebhookSignature,
} from '../api/_lib/workflow/jiraOfficial';

async function main() {
  clearBusinessWorkflowMemoryForTest();
  process.env.JIRA_WEBHOOK_SECRET = 'phase6_e2e_secret';
  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  // 1. Seed & publish Demand Discovery template as Admin
  const seeded = await seedDemandDiscoveryTemplate('admin_e2e');
  assert.equal(seeded.ok, true);
  if (!seeded.ok) throw new Error('Seed failed');
  assert.equal(seeded.template.status, 'PUBLISHED');
  console.log('PASS: 1. Demand Discovery template seeded and published');

  // 2. Assign to tenant_dd_e2e (Admin-only)
  const assigned = await assignWorkflowTemplateToTenant({
    actorScope: 'ADMIN',
    adminUserId: 'admin_e2e',
    templateId: seeded.template.id,
    tenantId: 'tenant_dd_e2e',
    startDate: '2026-12-18',
    dueDate: '2027-01-31',
  });
  assert.equal(assigned.ok, true);
  if (!assigned.ok) throw new Error('Assign failed');
  assert.equal(assigned.worklists.length, 9);
  const instId = assigned.instance.id;
  console.log('PASS: 2. Assigned Demand Discovery to tenant_dd_e2e (9 worklists cloned)');

  // 3. Tenant isolation & RBAC checks
  const otherTenantList = await listWorkflowInstances({ actorScope: 'CUSTOMER', tenantId: 'tenant_other' });
  assert.equal(otherTenantList.length, 0);
  const otherTenantDetail = await getWorkflowInstanceDetail({
    instanceId: instId,
    actorScope: 'CUSTOMER',
    tenantId: 'tenant_other',
  });
  assert.equal(otherTenantDetail, null);
  console.log('PASS: 3. Cross-tenant isolation enforced');

  // 4. Customer completes first task (dd_upload_offering) -> unlocks dd_define_value_prop
  const uploadTask = assigned.tasks.find((t) => t.taskKey === 'dd_upload_offering')!;
  const defValueTask = assigned.tasks.find((t) => t.taskKey === 'dd_define_value_prop')!;
  assert.equal(uploadTask.status, 'PENDING');
  assert.equal(defValueTask.status, 'LOCKED');

  const upRes = await updateInstanceTaskProgress({
    taskId: uploadTask.id,
    actorScope: 'CUSTOMER',
    actorUserId: 'cust_e2e',
    tenantId: 'tenant_dd_e2e',
    action: 'COMPLETE',
    submissionPayload: { customerNote: 'Uploaded pricing tiers', evidenceAttachment: { filename: 'tiers.pdf' } },
  });
  assert.equal(upRes.ok, true);

  let adminDet = (await getWorkflowInstanceDetail({ instanceId: instId, actorScope: 'ADMIN' }))!;
  assert.equal(adminDet.tasks.find((t) => t.taskKey === 'dd_define_value_prop')?.status, 'PENDING');
  console.log('PASS: 4. Customer task submission unlocked downstream internal task');

  // 5. Mocked Jira PROF sync + webhook status updates + Admin verification
  await saveJiraAdminConnection({
    adminUserId: 'admin_e2e',
    connectionStatus: 'CONNECTED',
    cloudId: 'cloud_e2e',
    siteName: 'E2E Test',
    siteUrl: 'https://e2e.atlassian.net',
    selectedProjectKey: 'PROF',
    selectedProjectName: 'ProfitMachines',
    selectedIssueTypeId: '10001',
    selectedIssueTypeName: 'Task',
    tokens: { access_token: 'e2e_tok', refresh_token: 'e2e_ref', expiry_date: Date.now() + 3600_000 },
  });

  let issueSeq = 900;
  const mockJiraFetch: typeof fetch = async () => {
    issueSeq++;
    return new Response(JSON.stringify({ id: String(80000 + issueSeq), key: `PROF-${issueSeq}` }), { status: 201 });
  };

  const j1 = await createJiraIssueForWorkflowTask({
    taskId: defValueTask.id,
    adminUserId: 'admin_e2e',
    fetchImpl: mockJiraFetch,
  });
  assert.equal(j1.ok, true);
  if (!j1.ok) throw new Error('Jira sync 1 failed');
  assert.equal(j1.jiraIssueKey, 'PROF-901');

  const whPayload = JSON.stringify({
    webhookEvent: 'jira:issue_updated',
    timestamp: '2026-12-18T14:00:00Z',
    issue: { id: j1.jiraIssueId, key: 'PROF-901', fields: { status: { name: 'Done' } } },
  });
  const sig = 'sha256=' + crypto.createHmac('sha256', 'phase6_e2e_secret').update(whPayload).digest('hex');
  assert.equal(verifyJiraWebhookSignature(Buffer.from(whPayload), sig), true);

  const whRes = await processJiraWebhookPayload({ payload: JSON.parse(whPayload), idempotencyKey: 'e2e_prof_901_done' });
  assert.equal(whRes.ok, true);

  adminDet = (await getWorkflowInstanceDetail({ instanceId: instId, actorScope: 'ADMIN' }))!;
  assert.equal(adminDet.tasks.find((t) => t.id === defValueTask.id)?.status, 'PENDING_ADMIN_VERIFICATION');

  // Verify customer view strips Jira key
  const custDet = (await getWorkflowInstanceDetail({
    instanceId: instId,
    actorScope: 'CUSTOMER',
    tenantId: 'tenant_dd_e2e',
  }))!;
  assert.equal(custDet.tasks.find((t) => t.id === defValueTask.id)?.jiraIssueKey, null);

  // Admin verifies dd_define_value_prop -> unlocks dd_build_icp
  const v1 = await verifyAndCompleteTask({ actorScope: 'ADMIN', adminUserId: 'admin_e2e', taskId: defValueTask.id });
  assert.equal(v1.ok, true);
  adminDet = (await getWorkflowInstanceDetail({ instanceId: instId, actorScope: 'ADMIN' }))!;
  const icpTask = adminDet.tasks.find((t) => t.taskKey === 'dd_build_icp')!;
  assert.equal(icpTask.status, 'PENDING');
  console.log('PASS: 5. Mocked PROF-901 sync, webhook Done -> PENDING_ADMIN_VERIFICATION, Admin verify -> COMPLETED');

  // 6. Complete dd_build_icp via Jira + Admin verify -> unlocks dd_confirm_icp (CUSTOMER_SIGNOFF)
  const j2 = await createJiraIssueForWorkflowTask({
    taskId: icpTask.id,
    adminUserId: 'admin_e2e',
    fetchImpl: mockJiraFetch,
  });
  assert.equal(j2.ok, true);
  if (!j2.ok) throw new Error('Jira sync 2 failed');

  await processJiraWebhookPayload({
    payload: {
      webhookEvent: 'jira:issue_updated',
      timestamp: '2026-12-18T14:05:00Z',
      issue: { id: j2.jiraIssueId, key: j2.jiraIssueKey, fields: { status: { name: 'Done' } } },
    },
    idempotencyKey: 'e2e_prof_902_done',
  });
  await verifyAndCompleteTask({ actorScope: 'ADMIN', adminUserId: 'admin_e2e', taskId: icpTask.id });

  adminDet = (await getWorkflowInstanceDetail({ instanceId: instId, actorScope: 'ADMIN' }))!;
  const confirmIcp = adminDet.tasks.find((t) => t.taskKey === 'dd_confirm_icp')!;
  assert.equal(confirmIcp.status, 'PENDING');

  const signOff = await updateInstanceTaskProgress({
    taskId: confirmIcp.id,
    actorScope: 'CUSTOMER',
    actorUserId: 'cust_e2e',
    tenantId: 'tenant_dd_e2e',
    action: 'APPROVE',
    submissionPayload: { customerNote: 'ICP approved by VP Sales' },
  });
  assert.equal(signOff.ok, true);
  if (signOff.ok) assert.equal(signOff.task.status, 'COMPLETED');
  console.log('PASS: 6. Downstream ICP task verified and CUSTOMER_SIGNOFF completed');

  // 7. KPI snapshot update
  const snaps = await syncWorkflowKpiSnapshots({
    instanceId: instId,
    tenantId: 'tenant_dd_e2e',
    metricValues: {
      total_leads: 250,
      lead_qualification_rate: 42,
      qualified_pipeline_value: 620000,
      sales_conversion_rate: 28,
      total_recognized_revenue: 195000,
    },
  });
  assert.equal(snaps.length, 5);
  assert.equal(snaps.find((s) => s.metricId === 'total_recognized_revenue')?.currentValue, 195000);
  console.log('PASS: 7. Workflow KPI snapshots updated across all 5 Demand Discovery metrics');

  console.log('\nAll Phase 6 Demand Discovery End-to-End tests passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
