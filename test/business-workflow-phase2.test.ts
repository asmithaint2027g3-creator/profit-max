import assert from 'node:assert/strict';
import {
  archiveWorkflowTemplate,
  assignWorkflowTemplateToTenant,
  clearBusinessWorkflowMemoryForTest,
  createNewTemplateVersion,
  createWorkflowTemplate,
  evaluateAndEscalateWorkflowSlas,
  evaluateWorklistClassifications,
  getWorkflowInstanceDetail,
  getWorkflowTemplateDetail,
  handleJiraTaskStatusSync,
  linkTaskToJiraIssue,
  listVerificationQueueTasks,
  listWorkflowInstances,
  listWorkflowMonitoringOverview,
  prepareEligibleJiraTasksForInstance,
  publishWorkflowTemplate,
  seedDemandDiscoveryTemplate,
  syncWorkflowKpiSnapshots,
  updateInstanceTaskProgress,
  updateWorkflowTemplate,
  verifyAndCompleteTask,
  WORKLIST_CLASSIFICATIONS,
} from '../api/_lib/workflow/businessWorkflowEngine';
import {
  createJiraIssueForWorkflowTask,
  listJiraSyncEvents,
  processJiraWebhookPayload,
  saveJiraAdminConnection,
  verifyJiraWebhookSignature,
} from '../api/_lib/workflow/jiraOfficial';
import { computeExecutiveOverviewState } from '../apps/customer/src/lib/executiveAnalyticsEngine';
import { getMetricCalculationDetail } from '../apps/customer/src/lib/metricRegistry';
import { resolveReportingWindow } from '../apps/customer/src/lib/reportingPeriod';

async function runTest(name: string, fn: () => Promise<void> | void) {
  await fn();
  console.log(`PASS: ${name}`);
}

async function main() {
  clearBusinessWorkflowMemoryForTest();

  await runTest('Template CRUD, editing, versioning, archiving, and Admin-only RBAC', async () => {
    const custAttempt = await createWorkflowTemplate({
      actorScope: 'CUSTOMER',
      adminUserId: 'cust_1',
      key: 'illegal_tpl',
      name: 'Illegal',
      businessObjective: 'Test',
      stages: [{ stageOrder: 1, name: 'S1', worklists: [] }],
    });
    assert.equal(custAttempt.ok, false);
    if (!custAttempt.ok) assert.equal(custAttempt.status, 403);

    const created = await createWorkflowTemplate({
      actorScope: 'ADMIN',
      adminUserId: 'admin_1',
      key: 'rev_ops_v1',
      name: 'RevOps Audit',
      businessObjective: 'Accelerate Pipeline',
      stages: [
        {
          stageOrder: 1,
          name: 'Stage 1',
          worklists: [
            {
              worklistOrder: 1,
              name: 'WL 1',
              classifications: ['ROLE_BASED', 'SLA_BASED'],
              assignedRole: 'RevOps',
              slaHours: 24,
              tasks: [
                {
                  taskKey: 't1',
                  taskOrder: 1,
                  title: 'Submit CRM export',
                  assigneeType: 'CUSTOMER',
                  approvalRule: 'NONE',
                },
              ],
            },
          ],
        },
      ],
    });
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const edited = await updateWorkflowTemplate({
      actorScope: 'ADMIN',
      templateId: created.template.id,
      name: 'RevOps Audit Updated',
    });
    assert.equal(edited.ok, true);
    if (edited.ok) assert.equal(edited.template.name, 'RevOps Audit Updated');

    // Cannot assign DRAFT template
    const draftAssign = await assignWorkflowTemplateToTenant({
      actorScope: 'ADMIN',
      adminUserId: 'admin_1',
      templateId: created.template.id,
      tenantId: 'tenant_alpha',
    });
    assert.equal(draftAssign.ok, false);
    if (!draftAssign.ok) assert.equal(draftAssign.status, 409);

    const pub = await publishWorkflowTemplate({ actorScope: 'ADMIN', templateId: created.template.id });
    assert.equal(pub.ok, true);

    const ver = await createNewTemplateVersion({
      actorScope: 'ADMIN',
      adminUserId: 'admin_1',
      templateId: created.template.id,
    });
    assert.equal(ver.ok, true);
    if (ver.ok) {
      assert.equal(ver.template.version, 2);
      assert.equal(ver.template.status, 'DRAFT');
    }

    const arch = await archiveWorkflowTemplate({ actorScope: 'ADMIN', templateId: created.template.id });
    assert.equal(arch.ok, true);
    if (arch.ok) assert.equal(arch.template.status, 'ARCHIVED');
  });

  await runTest('Demand Discovery template seed, tenant assignment, and all 10 classifications', async () => {
    const seeded = await seedDemandDiscoveryTemplate('admin_1');
    assert.equal(seeded.ok, true);
    if (!seeded.ok) return;

    const tplDetail = await getWorkflowTemplateDetail(seeded.template.id);
    assert.ok(tplDetail);
    assert.equal(tplDetail.stages.length, 5);
    assert.equal(tplDetail.worklists.length, 9);

    // Verify all 10 classifications are represented across the Demand Discovery worklists
    const covered = new Set<string>();
    for (const wl of tplDetail.worklists) {
      for (const c of wl.classifications) covered.add(c);
    }
    for (const c of WORKLIST_CLASSIFICATIONS) {
      assert.ok(covered.has(c), `Missing classification ${c} in Demand Discovery template`);
    }

    // Customer cannot assign workflows
    const custAssign = await assignWorkflowTemplateToTenant({
      actorScope: 'CUSTOMER',
      adminUserId: 'cust_1',
      templateId: seeded.template.id,
      tenantId: 'tenant_alpha',
    });
    assert.equal(custAssign.ok, false);
    if (!custAssign.ok) assert.equal(custAssign.status, 403);

    const assigned = await assignWorkflowTemplateToTenant({
      actorScope: 'ADMIN',
      adminUserId: 'admin_1',
      templateId: seeded.template.id,
      tenantId: 'tenant_alpha',
    });
    assert.equal(assigned.ok, true);
    if (!assigned.ok) return;
    assert.equal(assigned.worklists.length, 9);
    assert.ok(assigned.tasks.length >= 10);

    // Check classification evaluation on multi-classified worklists
    const leadQualWl = assigned.worklists.find((w) => w.name === 'Lead Qualification')!;
    const leadQualTasks = assigned.tasks.filter((t) => t.worklistId === leadQualWl.id);
    const meta = evaluateWorklistClassifications(leadQualWl, leadQualTasks);
    assert.equal(meta.isDependencyLocked, true);
    assert.equal(meta.requiresApproval, true);
    assert.equal(meta.priorityRank, 4);
  });

  await runTest('Task dependencies, approval gates, tenant isolation & Jira PROF sync', async () => {
    const instances = await listWorkflowInstances({ actorScope: 'ADMIN', tenantId: 'tenant_alpha' });
    assert.equal(instances.length, 1);
    const instId = instances[0].id;

    // Cross-tenant isolation check
    const betaView = await getWorkflowInstanceDetail({
      instanceId: instId,
      actorScope: 'CUSTOMER',
      tenantId: 'tenant_beta',
    });
    assert.equal(betaView, null);

    const alphaDetail = await getWorkflowInstanceDetail({
      instanceId: instId,
      actorScope: 'ADMIN',
    });
    assert.ok(alphaDetail);

    const uploadTask = alphaDetail.tasks.find((t) => t.taskKey === 'dd_upload_offering')!;
    const defineValueTask = alphaDetail.tasks.find((t) => t.taskKey === 'dd_define_value_prop')!;
    assert.equal(uploadTask.status, 'PENDING');
    assert.equal(defineValueTask.status, 'LOCKED');

    // Locked task cannot be started
    const lockedAttempt = await updateInstanceTaskProgress({
      taskId: defineValueTask.id,
      actorScope: 'ADMIN',
      actorUserId: 'admin_1',
      action: 'START',
    });
    assert.equal(lockedAttempt.ok, false);
    if (!lockedAttempt.ok) assert.equal(lockedAttempt.status, 409);

    // Customer completes dd_upload_offering -> automatically unlocks dd_define_value_prop
    const subRes = await updateInstanceTaskProgress({
      taskId: uploadTask.id,
      actorScope: 'CUSTOMER',
      actorUserId: 'cust_alpha',
      tenantId: 'tenant_alpha',
      action: 'COMPLETE',
      submissionPayload: { documentName: 'Pricing_2026.pdf' },
    });
    assert.equal(subRes.ok, true);

    const eligibleJira = await prepareEligibleJiraTasksForInstance(instId);
    assert.ok(eligibleJira.some((t) => t.taskKey === 'dd_define_value_prop'));

    // Link Jira PROF issue and prevent duplicates
    const linked = await linkTaskToJiraIssue({
      taskId: defineValueTask.id,
      jiraIssueId: '10001',
      jiraIssueKey: 'PROF-101',
      jiraProjectKey: 'PROF',
    });
    assert.equal(linked.ok, true);
    const dupLink = await linkTaskToJiraIssue({
      taskId: defineValueTask.id,
      jiraIssueId: '10002',
      jiraIssueKey: 'PROF-102',
    });
    assert.equal(dupLink.ok, false);
    if (!dupLink.ok) assert.equal(dupLink.status, 409);

    // Customer view strips internal Jira keys
    const custDetail = await getWorkflowInstanceDetail({
      instanceId: instId,
      actorScope: 'CUSTOMER',
      tenantId: 'tenant_alpha',
    });
    assert.ok(custDetail);
    const custViewTask = custDetail.tasks.find((t) => t.taskKey === 'dd_define_value_prop')!;
    assert.equal(custViewTask.jiraIssueKey, null);
    assert.equal(custViewTask.jiraProjectKey, null);

    // Jira webhook Done -> PENDING_ADMIN_VERIFICATION (customer cannot bypass ADMIN_APPROVAL)
    const syncRes = await handleJiraTaskStatusSync({ jiraIssueKey: 'PROF-101', jiraStatus: 'Done' });
    assert.equal(syncRes.ok, true);
    assert.equal(syncRes.task?.status, 'PENDING_ADMIN_VERIFICATION');

    const bypassAttempt = await updateInstanceTaskProgress({
      taskId: defineValueTask.id,
      actorScope: 'CUSTOMER',
      actorUserId: 'cust_alpha',
      tenantId: 'tenant_alpha',
      action: 'APPROVE',
    });
    assert.equal(bypassAttempt.ok, false);
    if (!bypassAttempt.ok) assert.equal(bypassAttempt.status, 403);

    // Admin verifies -> COMPLETED and unlocks dd_build_icp
    const verified = await verifyAndCompleteTask({
      actorScope: 'ADMIN',
      adminUserId: 'admin_1',
      taskId: defineValueTask.id,
    });
    assert.equal(verified.ok, true);
    if (verified.ok) assert.equal(verified.task.status, 'COMPLETED');

    const afterVerify = await getWorkflowInstanceDetail({ instanceId: instId, actorScope: 'ADMIN' });
    const icpTask = afterVerify?.tasks.find((t) => t.taskKey === 'dd_build_icp')!;
    assert.equal(icpTask.status, 'PENDING');
  });

  await runTest('SLA breach detection, priority escalation & KPI snapshot integration', async () => {
    const instances = await listWorkflowInstances({ actorScope: 'ADMIN', tenantId: 'tenant_alpha' });
    const inst = instances[0];

    // Simulate 10 days later to trigger SLA breach escalation
    const future = new Date(Date.now() + 10 * 24 * 3600 * 1000);
    const sla = await evaluateAndEscalateWorkflowSlas({ tenantId: 'tenant_alpha', now: future });
    assert.ok(sla.breachedTaskIds.length > 0);
    assert.ok(sla.escalatedCount > 0);

    // Compute live analytics via executiveAnalyticsEngine + metricRegistry
    const win = resolveReportingWindow({ preset: 'all_time', customStart: '', customEnd: '' }, new Date('2026-12-18T00:00:00Z'));
    const analytics = computeExecutiveOverviewState({
      manualHistory: [
        {
          reportingPeriod: 'November 2026',
          createdAt: '2026-11-30T00:00:00Z',
          metrics: { totalRevenue: 180000, newLeads: 220, sqls: 88, pipelineValue: 540000, wonDeals: 22, opportunities: 80 },
        },
      ],
      velocityHistory: [],
      standardEntities: [],
      resolvedWindow: win,
      currency: 'USD',
    });

    const metricMeta = getMetricCalculationDetail('total_revenue', analytics, win, 'USD', null);
    assert.ok(metricMeta.metricName.length > 0);
    assert.equal(metricMeta.calculationStatus, 'CALCULATED');

    const snaps = await syncWorkflowKpiSnapshots({
      instanceId: inst.id,
      tenantId: 'tenant_alpha',
      metricValues: {
        total_leads: analytics.current.newLeads,
        lead_qualification_rate: 40,
        qualified_pipeline_value: analytics.current.pipelineValue,
        sales_conversion_rate: analytics.current.salesConversionPct,
        total_recognized_revenue: analytics.current.totalRevenue,
      },
    });
    assert.equal(snaps.length, 5);
    assert.equal(snaps.find((s) => s.metricId === 'total_recognized_revenue')?.currentValue, 180000);
  });

  await runTest('Draft stage editing, monitoring overview & verification queue with rejection reason', async () => {
    const draft = await createWorkflowTemplate({
      actorScope: 'ADMIN',
      adminUserId: 'admin_1',
      key: 'draft_edit_v1',
      name: 'Draft Edit',
      businessObjective: 'Test Edit',
      stages: [{ stageOrder: 1, name: 'S1', worklists: [{ worklistOrder: 1, name: 'W1', classifications: ['ROLE_BASED'], tasks: [] }] }],
    });
    assert.equal(draft.ok, true);
    if (!draft.ok) return;

    const editedStages = await updateWorkflowTemplate({
      actorScope: 'ADMIN',
      templateId: draft.template.id,
      stages: [
        {
          stageOrder: 1,
          name: 'S1 Edited',
          worklists: [
            {
              worklistOrder: 1,
              name: 'W1 Edited',
              classifications: ['ROLE_BASED', 'APPROVAL_BASED'],
              tasks: [{ taskKey: 'dt1', taskOrder: 1, title: 'Submit form', assigneeType: 'CUSTOMER', approvalRule: 'ADMIN_APPROVAL' }],
            },
          ],
        },
      ],
    });
    assert.equal(editedStages.ok, true);
    const det = await getWorkflowTemplateDetail(draft.template.id);
    assert.equal(det?.stages[0].name, 'S1 Edited');
    assert.equal(det?.tasks[0].taskKey, 'dt1');

    const mon = await listWorkflowMonitoringOverview();
    assert.ok(mon.length >= 1 && mon[0].totalTasks >= 10);

    // Trigger rejection on an admin-approval task and verify queue behavior
    const pub = await publishWorkflowTemplate({ actorScope: 'ADMIN', templateId: draft.template.id });
    assert.equal(pub.ok, true);
    const inst = await assignWorkflowTemplateToTenant({
      actorScope: 'ADMIN',
      adminUserId: 'admin_1',
      templateId: draft.template.id,
      tenantId: 'tenant_gamma',
    });
    assert.equal(inst.ok, true);
    if (!inst.ok) return;

    const taskId = inst.tasks[0].id;
    await updateInstanceTaskProgress({
      taskId,
      actorScope: 'CUSTOMER',
      actorUserId: 'cust_gamma',
      tenantId: 'tenant_gamma',
      action: 'SUBMIT',
      submissionPayload: { note: 'Initial draft' },
    });

    const queue = await listVerificationQueueTasks();
    assert.ok(queue.some((q) => q.task.id === taskId));

    const rej = await updateInstanceTaskProgress({
      taskId,
      actorScope: 'ADMIN',
      actorUserId: 'admin_1',
      action: 'REJECT',
      note: 'Missing pricing breakdown',
    });
    assert.equal(rej.ok, true);
    if (rej.ok) {
      assert.equal(rej.task.status, 'REJECTED');
      assert.equal(rej.task.submissionPayloadJson.rejectionReason, 'Missing pricing breakdown');
    }
  });

  await runTest('Customer UI route registration, internal task write-block, and evidence submission', async () => {
    const { ALL_VALID_ROUTE_IDS } = await import('../apps/customer/src/lib/navigationSchema');
    assert.ok(ALL_VALID_ROUTE_IDS.has('workflow/assigned'), 'Expected workflow/assigned route to be registered');

    const alphaInsts = await listWorkflowInstances({ actorScope: 'CUSTOMER', tenantId: 'tenant_alpha' });
    assert.equal(alphaInsts.length, 1);
    const alphaDet = await getWorkflowInstanceDetail({
      instanceId: alphaInsts[0].id,
      actorScope: 'CUSTOMER',
      tenantId: 'tenant_alpha',
    });
    assert.ok(alphaDet);

    // Customer cannot modify an INTERNAL_TEAM task directly
    const internalTask = alphaDet.tasks.find((t) => t.assigneeType === 'INTERNAL_TEAM' && t.status !== 'LOCKED');
    assert.ok(internalTask);
    if (internalTask) {
      const custWriteInternal = await updateInstanceTaskProgress({
        taskId: internalTask.id,
        actorScope: 'CUSTOMER',
        actorUserId: 'cust_alpha',
        tenantId: 'tenant_alpha',
        action: 'SUBMIT',
        submissionPayload: { customerNote: 'Attempted override' },
      });
      assert.equal(custWriteInternal.ok, false);
      if (!custWriteInternal.ok) assert.equal(custWriteInternal.status, 403);
    }

    // Customer can submit evidence on a CUSTOMER task
    const custTask = alphaDet.tasks.find((t) => t.assigneeType === 'CUSTOMER' && t.status === 'PENDING');
    if (custTask) {
      const okSub = await updateInstanceTaskProgress({
        taskId: custTask.id,
        actorScope: 'CUSTOMER',
        actorUserId: 'cust_alpha',
        tenantId: 'tenant_alpha',
        action: 'SUBMIT',
        submissionPayload: {
          customerNote: 'Connected CRM source',
          evidenceAttachment: { filename: 'crm_screenshot.png', mimeType: 'image/png', sizeBytes: 12400 },
        },
      });
      assert.equal(okSub.ok, true);
    }
  });

  await runTest('Phase 5: Outbound PROF task creation, 429 retry, duplicate block & inbound webhook sync (mocked)', async () => {
    process.env.JIRA_WEBHOOK_SECRET = 'phase5_test_secret';
    process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

    await saveJiraAdminConnection({
      adminUserId: 'admin_1',
      connectionStatus: 'CONNECTED',
      cloudId: 'cloud_test_1',
      siteName: 'ProfitMachines Test',
      siteUrl: 'https://test.atlassian.net',
      selectedProjectKey: 'PROF',
      selectedProjectName: 'ProfitMachines',
      selectedIssueTypeId: '10001',
      selectedIssueTypeName: 'Task',
      tokens: { access_token: 'mock_tok', refresh_token: 'mock_ref', expiry_date: Date.now() + 3600_000 },
    });

    const alphaInsts = await listWorkflowInstances({ actorScope: 'ADMIN', tenantId: 'tenant_alpha' });
    const det = await getWorkflowInstanceDetail({ instanceId: alphaInsts[0].id, actorScope: 'ADMIN' });
    assert.ok(det);

    const custTask = det.tasks.find((t) => t.assigneeType === 'CUSTOMER')!;
    const custJiraAttempt = await createJiraIssueForWorkflowTask({ taskId: custTask.id, adminUserId: 'admin_1' });
    assert.equal(custJiraAttempt.ok, false);
    if (!custJiraAttempt.ok) assert.equal(custJiraAttempt.status, 400);

    const lockedTask = det.tasks.find((t) => t.assigneeType === 'INTERNAL_TEAM' && t.status === 'LOCKED')!;
    const lockedAttempt = await createJiraIssueForWorkflowTask({ taskId: lockedTask.id, adminUserId: 'admin_1' });
    assert.equal(lockedAttempt.ok, false);
    if (!lockedAttempt.ok) assert.equal(lockedAttempt.status, 409);

    const readyTask = det.tasks.find(
      (t) => t.assigneeType === 'INTERNAL_TEAM' && t.syncToJira && t.status !== 'LOCKED' && !t.jiraIssueKey
    )!;
    assert.ok(readyTask, 'Expected an unlocked INTERNAL_TEAM task eligible for Jira sync');

    // Simulate 429 rate limit followed by 201 Created
    let callCount = 0;
    const mockFetch: typeof fetch = async () => {
      callCount++;
      if (callCount === 1) {
        return new Response(JSON.stringify({ errorMessages: ['Rate limited'] }), { status: 429 });
      }
      return new Response(JSON.stringify({ id: '55001', key: 'PROF-550' }), { status: 201 });
    };

    const created = await createJiraIssueForWorkflowTask({
      taskId: readyTask.id,
      adminUserId: 'admin_1',
      fetchImpl: mockFetch,
    });
    assert.equal(created.ok, true);
    assert.equal(callCount, 2);
    if (created.ok) {
      assert.equal(created.jiraIssueKey, 'PROF-550');
      assert.equal(created.jiraProjectKey, 'PROF');
      assert.equal(created.alreadyExisted, false);
    }

    // Duplicate prevention
    const dup = await createJiraIssueForWorkflowTask({
      taskId: readyTask.id,
      adminUserId: 'admin_1',
      fetchImpl: mockFetch,
    });
    assert.equal(dup.ok, true);
    if (dup.ok) assert.equal(dup.alreadyExisted, true);

    // Webhook signature + Done -> PENDING_ADMIN_VERIFICATION + duplicate skip
    const cryptoMod = await import('node:crypto');
    const webhookBody = JSON.stringify({
      webhookEvent: 'jira:issue_updated',
      timestamp: '2026-12-18T12:00:00Z',
      issue: { id: '55001', key: 'PROF-550', fields: { status: { name: 'Done' } } },
    });
    const sig = 'sha256=' + cryptoMod.createHmac('sha256', 'phase5_test_secret').update(webhookBody).digest('hex');
    assert.equal(verifyJiraWebhookSignature(Buffer.from(webhookBody), sig), true);
    assert.equal(verifyJiraWebhookSignature(Buffer.from(webhookBody), 'sha256=bad'), false);

    const wh1 = await processJiraWebhookPayload({ payload: JSON.parse(webhookBody), idempotencyKey: 'wh_prof_550_done' });
    assert.equal(wh1.ok, true);
    assert.equal(wh1.action, 'workflow_task_synced');

    const whDup = await processJiraWebhookPayload({ payload: JSON.parse(webhookBody), idempotencyKey: 'wh_prof_550_done' });
    assert.equal(whDup.ok, true);
    assert.equal(whDup.skipped, true);

    const afterWh = await getWorkflowInstanceDetail({ instanceId: alphaInsts[0].id, actorScope: 'ADMIN' });
    const syncedTask = afterWh?.tasks.find((t) => t.id === readyTask.id)!;
    assert.equal(syncedTask.status, 'PENDING_ADMIN_VERIFICATION');

    // Customer view still hides all Jira identifiers
    const custDet = await getWorkflowInstanceDetail({
      instanceId: alphaInsts[0].id,
      actorScope: 'CUSTOMER',
      tenantId: 'tenant_alpha',
    });
    const custViewSynced = custDet?.tasks.find((t) => t.id === readyTask.id)!;
    assert.equal(custViewSynced.jiraIssueKey, null);
    assert.equal(custViewSynced.jiraProjectKey, null);

    // Admin verifies -> COMPLETED
    const verified = await verifyAndCompleteTask({ actorScope: 'ADMIN', adminUserId: 'admin_1', taskId: readyTask.id });
    assert.equal(verified.ok, true);
    if (verified.ok) assert.equal(verified.task.status, 'COMPLETED');

    const events = await listJiraSyncEvents();
    assert.ok(events.some((e) => e.jiraIssueKey === 'PROF-550'));
  });

  console.log('\nAll Phase 2 Business Workflow tests passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
