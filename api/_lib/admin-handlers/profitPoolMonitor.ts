import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requirePermission } from '../rbac.js';
import { isSupabaseConfigured, sbSelect } from '../supabase-admin.js';
import { DEFAULT_DAG_DEFINITION } from '../agents/profit-pool-workflow/ProfitPoolWorkflowOrchestrator.js';
import { createAgentRegistry } from '../agents/profit-pool-discovery/shared/AgentRegistry.js';

export interface ProfitPoolMonitorDeps {
  requirePerm?: typeof requirePermission;
  listWorkflowRows?: () => Promise<any[]>;
}

async function defaultListWorkflowRows(): Promise<any[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }
  const rows = await sbSelect(
    'standard_business_entities',
    'entity_type=eq.companies&provider_record_id=like.profit_pool_workflow*&order=updated_at.desc&limit=50'
  );
  return Array.isArray(rows) ? rows : [];
}

function toSafeMonitorExecution(row: any, registry: ReturnType<typeof createAgentRegistry>) {
  const payload = row?.payload || {};
  const steps = payload.steps || {};
  const agentList = registry.listAgents();

  const agents = agentList.map((cfg: any) => {
    const step = steps[cfg.agent_id] || null;
    const activities = Array.isArray(step?.activities) ? step.activities : [];
    return {
      agentId: cfg.agent_id,
      agentName: cfg.agent_name,
      status: step?.status || 'PENDING',
      totalActivities: cfg.activities.length,
      completedActivities: activities.filter((a: any) => a.status === 'COMPLETED').length,
      failedActivities: activities.filter((a: any) => a.status === 'FAILED').length,
      skippedActivities: activities.filter(
        (a: any) => a.status === 'SKIPPED' || a.status === 'SKIPPED_NO_VERIFIED_INPUTS' || a.status === 'UNAVAILABLE'
      ).length,
      startedAt: step?.startedAt || null,
      completedAt: step?.completedAt || null,
      durationMs: typeof step?.durationMs === 'number' ? step.durationMs : 0,
      retryCount: typeof step?.retryCount === 'number' ? step.retryCount : 0,
      errors: Array.isArray(step?.errors) ? step.errors : [],
    };
  });

  const activities = registry.listActivities().map((actMeta: any) => {
    const step = steps[actMeta.agentId] || null;
    const recorded = Array.isArray(step?.activities)
      ? step.activities.find((a: any) => a.activityId === actMeta.activity_id)
      : null;
    const startedMs = recorded?.startedAt ? Date.parse(recorded.startedAt) : NaN;
    const completedMs = recorded?.completedAt ? Date.parse(recorded.completedAt) : NaN;
    const durationMs =
      !Number.isNaN(startedMs) && !Number.isNaN(completedMs) ? Math.max(0, completedMs - startedMs) : 0;

    return {
      activityId: actMeta.activity_id,
      activityName: actMeta.activity_name,
      parentAgentId: actMeta.agentId,
      parentAgentName: actMeta.agentName,
      classification: actMeta.classification,
      executionMethod: actMeta.executionMethod,
      status: recorded?.status || (step?.status === 'SKIPPED_NO_VERIFIED_INPUTS' ? 'SKIPPED_NO_VERIFIED_INPUTS' : 'PENDING'),
      startedAt: recorded?.startedAt || null,
      completedAt: recorded?.completedAt || null,
      durationMs,
      retryCount: typeof step?.retryCount === 'number' ? step.retryCount : 0,
      errorSummary: recorded?.errorMessage || recorded?.errorCode || null,
    };
  });

  const totalDurationMs = agents.reduce((sum: number, a: any) => sum + (a.durationMs || 0), 0);
  const unavailableCount = agents.filter((a: any) => a.status === 'UNAVAILABLE').length;

  return {
    id: row?.id || payload.executionId || row?.provider_record_id || 'exec',
    executionId: payload.executionId || row?.id || null,
    tenantId: row?.tenant_id || row?.tenantId || 'unknown',
    mode: payload.mode || 'sequential',
    websiteUrl: payload.outputs?.companyProfile?.website_url || null,
    status: payload.workflowStatus || 'UNKNOWN',
    failedStage: payload.failedStage || null,
    updatedAt: row?.updated_at || row?.updatedAt || payload.completedAt || null,
    totalDurationMs,
    unavailableCount,
    agents,
    activities,
    evidenceSummary: payload.evidenceSummary || null,
  };
}

export async function profitPoolMonitorAdminHandler(
  req: VercelRequest,
  res: VercelResponse,
  deps?: ProfitPoolMonitorDeps
): Promise<VercelResponse | void> {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const permFn = deps?.requirePerm || requirePermission;
  const guard = await permFn(req, res, 'leads.read');
  if (!guard) return;

  try {
    const registry = createAgentRegistry();
    const listFn = deps?.listWorkflowRows || defaultListWorkflowRows;
    const rows = await listFn();

    const executions = rows.map((row) => toSafeMonitorExecution(row, registry));
    const totalExecutions = executions.length;
    const completedExecutions = executions.filter((e) => e.status === 'COMPLETED').length;
    const runningExecutions = executions.filter((e) => e.status === 'RUNNING').length;
    const failedExecutions = executions.filter((e) => e.status === 'FAILED').length;
    const partiallyCompletedExecutions = executions.filter((e) => e.status === 'PARTIAL_FAILURE').length;
    const avgDurationMs =
      totalExecutions > 0
        ? Math.round(executions.reduce((sum, e) => sum + e.totalDurationMs, 0) / totalExecutions)
        : 0;
    const unavailableIntegrations = executions.reduce((sum, e) => sum + e.unavailableCount, 0);

    return res.status(200).json({
      ok: true,
      overview: {
        totalExecutions,
        completedExecutions,
        runningExecutions,
        failedExecutions,
        partiallyCompletedExecutions,
        totalAgents: 8,
        totalActivities: 49,
        averageDurationMs: avgDurationMs,
        unavailableIntegrations,
      },
      dagDefinition: DEFAULT_DAG_DEFINITION,
      executions,
    });
  } catch (err: any) {
    return res.status(500).json({
      ok: false,
      error: err?.message || 'Failed to load Profit Pool monitor data.',
    });
  }
}
