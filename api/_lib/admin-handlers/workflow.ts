import type { VercelRequest, VercelResponse } from '@vercel/node';
import { DEFAULT_APP_URLS } from '../app-urls.js';
import { validateCsrf } from '../cookies.js';
import { requirePermission } from '../rbac.js';
import { writeAdminAuditLog } from '../supabase-admin.js';
import {
  buildJiraAuthorizeUrl,
  consumeJiraAdminOAuthState,
  createJiraAdminOAuthState,
  createJiraIssueForWorkRequest,
  createJiraIssueForWorkflowTask,
  disconnectJiraAdmin,
  exchangeJiraAuthCode,
  getJiraAdminConnectionState,
  listJiraProjectsAndIssueTypes,
  listJiraSyncEvents,
  processJiraWebhookPayload,
  reconcileLinkedJiraIssues,
  saveJiraAdminConnection,
  syncEligibleWorkflowTasksToJira,
  verifyJiraWebhookSignature,
} from '../workflow/jiraOfficial.js';
import {
  addWorkRequestComment,
  checkOverdueWorkRequests,
  getWorkRequestAttachmentForDownload,
  getWorkRequestDetail,
  listWorkflowNotifications,
  listWorkRequests,
  markNotificationRead,
  transitionWorkRequest,
  type WorkRequestPriority,
  type WorkRequestStatus,
} from '../workflow/workflowEngine.js';
import {
  archiveWorkflowTemplate,
  assignWorkflowTemplateToTenant,
  createNewTemplateVersion,
  createWorkflowTemplate,
  evaluateAndEscalateWorkflowSlas,
  getInstanceTaskEvidenceForDownload,
  getWorkflowInstanceDetail,
  getWorkflowTemplateDetail,
  listWorkflowInstances,
  listWorkflowMonitoringOverview,
  listWorkflowTemplates,
  listVerificationQueueTasks,
  prepareEligibleJiraTasksForInstance,
  publishWorkflowTemplate,
  seedDemandDiscoveryTemplate,
  syncWorkflowKpiSnapshots,
  updateInstanceTaskProgress,
  updateWorkflowTemplate,
  verifyAndCompleteTask,
  type TemplateStatus,
} from '../workflow/businessWorkflowEngine.js';

export async function workflowAdminHandler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const guard = await requirePermission(req, res, 'leads.read');
    if (!guard) return;

    const section = String(req.query?.section || 'requests').trim();

    if (section === 'requests') {
      const status = typeof req.query?.status === 'string' ? req.query.status : undefined;
      const priority = typeof req.query?.priority === 'string' ? req.query.priority : undefined;
      const tenantId = typeof req.query?.tenantId === 'string' && req.query.tenantId !== 'ALL' ? req.query.tenantId : undefined;
      await checkOverdueWorkRequests();
      const requests = await listWorkRequests({ tenantId, status, priority });
      return res.status(200).json({ requests });
    }

    if (section === 'detail') {
      const id = String(req.query?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Work request id is required.' });
      const detail = await getWorkRequestDetail({ id, actorScope: 'ADMIN' });
      if (!detail) return res.status(404).json({ error: 'Work request not found.' });
      return res.status(200).json(detail);
    }

    if (section === 'attachment') {
      const id = String(req.query?.id || '').trim();
      const att = await getWorkRequestAttachmentForDownload({ attachmentId: id, actorScope: 'ADMIN' });
      if (!att) return res.status(404).json({ error: 'Attachment not found.' });
      return res.status(200).json({ attachment: att });
    }

    if (section === 'jira') {
      const intGuard = await requirePermission(req, res, 'integrations.read');
      if (!intGuard) return;
      const st = await getJiraAdminConnectionState();
      // Never return encryptedTokens to frontend
      const { encryptedTokens: _drop, ...safeState } = st;
      let projects: any[] = [];
      let issueTypes: any[] = [];
      if (st.connectionStatus === 'CONNECTED' && st.cloudId && req.query?.discover === '1') {
        const disc = await listJiraProjectsAndIssueTypes();
        if (disc.ok) {
          projects = disc.projects;
          issueTypes = disc.issueTypes;
        }
      }
      return res.status(200).json({ jira: safeState, projects, issueTypes });
    }

    if (section === 'sync-events') {
      const intGuard = await requirePermission(req, res, 'integrations.read');
      if (!intGuard) return;
      const events = await listJiraSyncEvents();
      return res.status(200).json({ events });
    }

    if (section === 'notifications') {
      const notifications = await listWorkflowNotifications({ recipientScope: 'ADMIN' });
      return res.status(200).json({ notifications });
    }

    if (section === 'templates') {
      const status = typeof req.query?.status === 'string' ? (req.query.status as TemplateStatus) : undefined;
      const templates = await listWorkflowTemplates({ status });
      return res.status(200).json({ templates });
    }

    if (section === 'template-detail') {
      const id = String(req.query?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Template id is required.' });
      const detail = await getWorkflowTemplateDetail(id);
      if (!detail) return res.status(404).json({ error: 'Workflow template not found.' });
      return res.status(200).json(detail);
    }

    if (section === 'instances') {
      const tenantId = typeof req.query?.tenantId === 'string' && req.query.tenantId !== 'ALL' ? req.query.tenantId : undefined;
      const instances = await listWorkflowInstances({ actorScope: 'ADMIN', tenantId });
      return res.status(200).json({ instances });
    }

    if (section === 'instance-detail') {
      const id = String(req.query?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Instance id is required.' });
      const detail = await getWorkflowInstanceDetail({ instanceId: id, actorScope: 'ADMIN' });
      if (!detail) return res.status(404).json({ error: 'Workflow instance not found.' });
      return res.status(200).json(detail);
    }

    if (section === 'eligible-jira-tasks') {
      const id = String(req.query?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Instance id is required.' });
      const tasks = await prepareEligibleJiraTasksForInstance(id);
      return res.status(200).json({ tasks });
    }

    if (section === 'monitoring') {
      const monitoring = await listWorkflowMonitoringOverview();
      return res.status(200).json({ monitoring });
    }

    if (section === 'verification-queue') {
      const queue = await listVerificationQueueTasks();
      return res.status(200).json({ queue });
    }

    if (section === 'task-evidence') {
      const taskId = typeof req.query.taskId === 'string' ? req.query.taskId : '';
      const attachmentId = typeof req.query.attachmentId === 'string' ? req.query.attachmentId : '';
      const evidence = await getInstanceTaskEvidenceForDownload({
        taskId,
        attachmentId,
        actorScope: 'ADMIN',
      });
      if (!evidence) return res.status(404).json({ error: 'Evidence attachment not found.' });
      return res.status(200).json({ evidence });
    }

    return res.status(400).json({ error: `Unsupported workflow section: ${section}` });
  }

  if (req.method === 'POST') {
    if (!validateCsrf(req)) {
      return res.status(403).json({ error: 'Invalid or missing CSRF token.', code: 'CSRF_INVALID' });
    }
    const action = String(req.body?.action || '').trim();

    if (action === 'jira_connect' || action === 'jira_disconnect' || action === 'jira_config' || action === 'jira_reconcile') {
      const permGuard = await requirePermission(req, res, 'settings.write');
      if (!permGuard) return;

      if (action === 'jira_connect') {
        const state = await createJiraAdminOAuthState(permGuard.userId);
        const auth = buildJiraAuthorizeUrl(state);
        if (!auth.url) {
          return res.status(422).json({
            success: false,
            code: 'JIRA_CREDENTIALS_MISSING',
            missingEnvVars: auth.missingEnvVars,
            error: `Official Jira OAuth credentials are missing: ${auth.missingEnvVars.join(', ')}`,
          });
        }
        return res.status(200).json({ success: true, authorizeUrl: auth.url });
      }

      if (action === 'jira_disconnect') {
        await disconnectJiraAdmin(permGuard.userId);
        writeAdminAuditLog({
          eventName: 'ADMIN_JIRA_DISCONNECTED',
          actorUserId: permGuard.userId,
          targetType: 'jira_admin_connections',
          targetId: 'official_jira',
          result: 'SUCCESS',
        }).catch(() => {});
        return res.status(200).json({ success: true });
      }

      if (action === 'jira_config') {
        const { selectedProjectKey, selectedProjectName, selectedIssueTypeId, selectedIssueTypeName, statusMappings } =
          req.body || {};
        const next = await saveJiraAdminConnection({
          adminUserId: permGuard.userId,
          selectedProjectKey,
          selectedProjectName,
          selectedIssueTypeId,
          selectedIssueTypeName,
          statusMappings,
        });
        const { encryptedTokens: _drop, ...safe } = next;
        return res.status(200).json({ success: true, jira: safe });
      }

      if (action === 'jira_reconcile') {
        const all = await listWorkRequests({});
        const result = await reconcileLinkedJiraIssues({ requests: all });
        return res.status(200).json({ success: true, ...result });
      }
    }

    const writeGuard = await requirePermission(req, res, 'leads.write');
    if (!writeGuard) return;

    const workRequestId = String(req.body?.workRequestId || '').trim();

    if (action === 'mark_notification_read') {
      const ok = await markNotificationRead({ id: String(req.body?.id || ''), recipientScope: 'ADMIN' });
      return res.status(ok ? 200 : 404).json({ success: ok });
    }

    if (action === 'comment') {
      const resC = await addWorkRequestComment({
        workRequestId,
        actorScope: 'ADMIN',
        actorUserId: writeGuard.userId,
        actorRole: writeGuard.role,
        body: String(req.body?.body || ''),
        visibility: req.body?.visibility === 'INTERNAL_ONLY' ? 'INTERNAL_ONLY' : 'CUSTOMER_VISIBLE',
      });
      if (!resC.ok) return res.status(resC.status).json({ error: resC.error });
      return res.status(201).json({ success: true, comment: resC.comment });
    }

    if (action === 'approve_and_create_jira') {
      const tr = await transitionWorkRequest({
        id: workRequestId,
        toStatus: 'APPROVED',
        actorScope: 'ADMIN',
        actorUserId: writeGuard.userId,
        actorRole: writeGuard.role,
        reason: String(req.body?.reason || 'Approved by ProfitMachines Admin.'),
        priority: req.body?.priority as WorkRequestPriority | undefined,
        dueDate: req.body?.dueDate !== undefined ? req.body.dueDate : undefined,
      });
      if (!tr.ok) return res.status(tr.status).json({ error: tr.error });

      let jiraResult: any = null;
      if (req.body?.createJiraIssue !== false) {
        jiraResult = await createJiraIssueForWorkRequest({
          workRequestId,
          adminUserId: writeGuard.userId,
          assigneeAccountId: typeof req.body?.assigneeAccountId === 'string' ? req.body.assigneeAccountId : undefined,
        });
      }

      writeAdminAuditLog({
        eventName: 'WORK_REQUEST_APPROVED',
        actorUserId: writeGuard.userId,
        targetType: 'work_requests',
        targetId: workRequestId,
        result: 'SUCCESS',
        metadata: { jiraIssueKey: jiraResult?.jiraIssueKey || null },
      }).catch(() => {});

      return res.status(200).json({
        success: true,
        request: tr.request,
        jira: jiraResult,
      });
    }

    if (action === 'create_jira_issue') {
      const jiraResult = await createJiraIssueForWorkRequest({
        workRequestId,
        adminUserId: writeGuard.userId,
        assigneeAccountId: typeof req.body?.assigneeAccountId === 'string' ? req.body.assigneeAccountId : undefined,
      });
      if (!jiraResult.ok) return res.status(jiraResult.status).json({ error: jiraResult.error });
      return res.status(200).json({ success: true, ...jiraResult });
    }

    if (action === 'transition') {
      const toStatus = String(req.body?.toStatus || '') as WorkRequestStatus;
      const tr = await transitionWorkRequest({
        id: workRequestId,
        toStatus,
        actorScope: 'ADMIN',
        actorUserId: writeGuard.userId,
        actorRole: writeGuard.role,
        reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined,
        assignedToUserId: req.body?.assignedToUserId,
        assignedToName: req.body?.assignedToName,
        priority: req.body?.priority as WorkRequestPriority | undefined,
        dueDate: req.body?.dueDate,
      });
      if (!tr.ok) return res.status(tr.status).json({ error: tr.error });

      writeAdminAuditLog({
        eventName: `WORK_REQUEST_${toStatus}`,
        actorUserId: writeGuard.userId,
        targetType: 'work_requests',
        targetId: workRequestId,
        result: 'SUCCESS',
      }).catch(() => {});

      return res.status(200).json({ success: true, request: tr.request });
    }

    if (action === 'seed_demand_discovery') {
      const r = await seedDemandDiscoveryTemplate(writeGuard.userId);
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      return res.status(200).json({ success: true, template: r.template });
    }

    if (action === 'create_template') {
      const r = await createWorkflowTemplate({
        actorScope: 'ADMIN',
        adminUserId: writeGuard.userId,
        key: req.body?.key,
        name: req.body?.name,
        businessObjective: req.body?.businessObjective,
        description: req.body?.description,
        targetKpis: req.body?.targetKpis,
        stages: req.body?.stages,
      });
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      return res.status(201).json({ success: true, template: r.template });
    }

    if (action === 'update_template') {
      const r = await updateWorkflowTemplate({
        actorScope: 'ADMIN',
        templateId: String(req.body?.templateId || ''),
        name: req.body?.name,
        businessObjective: req.body?.businessObjective,
        description: req.body?.description,
        targetKpis: req.body?.targetKpis,
        stages: req.body?.stages,
      });
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      return res.status(200).json({ success: true, template: r.template });
    }

    if (action === 'publish_template') {
      const r = await publishWorkflowTemplate({
        actorScope: 'ADMIN',
        templateId: String(req.body?.templateId || ''),
      });
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      return res.status(200).json({ success: true, template: r.template });
    }

    if (action === 'archive_template') {
      const r = await archiveWorkflowTemplate({
        actorScope: 'ADMIN',
        templateId: String(req.body?.templateId || ''),
      });
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      return res.status(200).json({ success: true, template: r.template });
    }

    if (action === 'version_template') {
      const r = await createNewTemplateVersion({
        actorScope: 'ADMIN',
        adminUserId: writeGuard.userId,
        templateId: String(req.body?.templateId || ''),
      });
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      return res.status(201).json({ success: true, template: r.template });
    }

    if (action === 'assign_template') {
      const r = await assignWorkflowTemplateToTenant({
        actorScope: 'ADMIN',
        adminUserId: writeGuard.userId,
        templateId: String(req.body?.templateId || ''),
        tenantId: String(req.body?.tenantId || ''),
        startDate: req.body?.startDate,
        dueDate: req.body?.dueDate,
        kpiTargets: req.body?.kpiTargets,
      });
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      return res.status(201).json({ success: true, instance: r.instance, worklists: r.worklists, tasks: r.tasks });
    }

    if (action === 'update_instance_task') {
      const r = await updateInstanceTaskProgress({
        taskId: String(req.body?.taskId || ''),
        actorScope: 'ADMIN',
        actorUserId: writeGuard.userId,
        action: req.body?.taskAction || 'START',
        submissionPayload: req.body?.submissionPayload,
        note: req.body?.note,
      });
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      return res.status(200).json({ success: true, task: r.task });
    }

    if (action === 'verify_instance_task') {
      const r = await verifyAndCompleteTask({
        actorScope: 'ADMIN',
        adminUserId: writeGuard.userId,
        taskId: String(req.body?.taskId || ''),
      });
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      return res.status(200).json({ success: true, task: r.task });
    }

    if (action === 'evaluate_slas') {
      const r = await evaluateAndEscalateWorkflowSlas({
        tenantId: typeof req.body?.tenantId === 'string' ? req.body.tenantId : undefined,
      });
      return res.status(200).json({ success: true, ...r });
    }

    if (action === 'sync_kpis') {
      const snapshots = await syncWorkflowKpiSnapshots({
        instanceId: String(req.body?.instanceId || ''),
        tenantId: String(req.body?.tenantId || ''),
        metricValues: req.body?.metricValues && typeof req.body.metricValues === 'object' ? req.body.metricValues : {},
      });
      return res.status(200).json({ success: true, snapshots });
    }

    if (action === 'sync_task_jira') {
      const r = await createJiraIssueForWorkflowTask({
        taskId: String(req.body?.taskId || ''),
        adminUserId: writeGuard.userId,
        assigneeAccountId: typeof req.body?.assigneeAccountId === 'string' ? req.body.assigneeAccountId : undefined,
      });
      if (!r.ok) return res.status(r.status).json({ error: r.error });
      return res.status(200).json({ success: true, ...r });
    }

    if (action === 'sync_instance_jira') {
      const r = await syncEligibleWorkflowTasksToJira({
        instanceId: String(req.body?.instanceId || ''),
        adminUserId: writeGuard.userId,
      });
      return res.status(200).json({ success: true, ...r });
    }

    return res.status(400).json({ error: `Unsupported workflow action: ${action}` });
  }

  return res.status(405).json({ error: 'Method not allowed.' });
}

export async function jiraCallbackAdminHandler(req: VercelRequest, res: VercelResponse) {
  const guard = await requirePermission(req, res, 'settings.write');
  if (!guard) return;

  const state = typeof req.query?.state === 'string' ? req.query.state.trim() : '';
  const code = typeof req.query?.code === 'string' ? req.query.code.trim() : '';
  const rawError = typeof req.query?.error === 'string' ? req.query.error.trim() : '';
  const redirectBase = DEFAULT_APP_URLS.admin;

  const stateCheck = await consumeJiraAdminOAuthState(state, guard.userId);
  if (!stateCheck.valid) {
    return res.redirect(302, `${redirectBase}?jira_oauth=error&reason=${encodeURIComponent(stateCheck.reason)}`);
  }
  if (rawError || !code) {
    return res.redirect(302, `${redirectBase}?jira_oauth=error&reason=${encodeURIComponent(rawError || 'missing_code')}`);
  }

  const ex = await exchangeJiraAuthCode(code);
  if (!ex.ok) {
    return res.redirect(302, `${redirectBase}?jira_oauth=error&reason=${encodeURIComponent(ex.error)}`);
  }

  await saveJiraAdminConnection({
    adminUserId: guard.userId,
    tokens: ex.tokens,
    cloudId: ex.site?.id || null,
    siteName: ex.site?.name || null,
    siteUrl: ex.site?.url || null,
    connectionStatus: 'CONNECTED',
    lastError: null,
  });

  writeAdminAuditLog({
    eventName: 'ADMIN_JIRA_CONNECTED',
    actorUserId: guard.userId,
    targetType: 'jira_admin_connections',
    targetId: 'official_jira',
    result: 'SUCCESS',
  }).catch(() => {});

  return res.redirect(302, `${redirectBase}?jira_oauth=connected`);
}

export async function jiraWebhookHandler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

  const rawBody: Buffer | string = Buffer.isBuffer((req as any).rawBody)
    ? (req as any).rawBody
    : typeof req.body === 'string'
      ? req.body
      : Buffer.isBuffer(req.body)
        ? req.body
        : '';

  const rawSig = req.headers['x-hub-signature'];
  const sig = Array.isArray(rawSig) ? rawSig[0] : String(rawSig || '');
  if (!verifyJiraWebhookSignature(rawBody, sig)) {
    return res.status(401).json({ error: 'Invalid Jira webhook signature.' });
  }

  let payload = req.body;
  if (!payload || typeof payload !== 'object' || Buffer.isBuffer(payload)) {
    try {
      const text = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody;
      payload = JSON.parse(text);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON webhook payload.' });
    }
  }

  const result = await processJiraWebhookPayload({ payload });
  return res.status(result.ok ? 200 : 202).json(result);
}
