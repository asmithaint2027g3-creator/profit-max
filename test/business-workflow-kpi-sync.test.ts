import assert from 'node:assert/strict';
import {
  assignWorkflowTemplateToTenant,
  clearBusinessWorkflowMemoryForTest,
  getWorkflowInstanceDetail,
  seedDemandDiscoveryTemplate,
  syncWorkflowKpiSnapshots,
} from '../api/_lib/workflow/businessWorkflowEngine.js';
import { computeWorkflowKpiMetricsForTenant } from '../api/_lib/workflow/workflowKpiSync.js';
import {
  clearStandardModelMemoryForTest,
  upsertStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel.js';
import { VIHANA_DEMO_TENANT_ID } from '../api/_lib/customer-handlers/demoDataset.js';

async function run() {
  console.log('=== PHASE 7.1 WORKFLOW KPI SYNCHRONIZATION TESTS ===');
  clearBusinessWorkflowMemoryForTest();
  clearStandardModelMemoryForTest();

  const seeded = await seedDemandDiscoveryTemplate('admin_kpi_test');
  assert.equal(seeded.ok, true);
  if (!seeded.ok) return;

  // 1. Empty dataset -> UNAVAILABLE, all KPIs null (never 0)
  {
    const assigned = await assignWorkflowTemplateToTenant({
      actorScope: 'ADMIN',
      adminUserId: 'admin_kpi_test',
      templateId: seeded.template.id,
      tenantId: 'tenant_kpi_empty',
    });
    assert.equal(assigned.ok, true);
    if (!assigned.ok) return;

    const summary = await computeWorkflowKpiMetricsForTenant({ tenantId: 'tenant_kpi_empty' });
    assert.equal(summary.dataClassification, 'UNAVAILABLE');
    assert.equal(summary.metricValues.total_leads, null);
    assert.equal(summary.metricValues.lead_qualification_rate, null);
    assert.equal(summary.metricValues.qualified_pipeline_value, null);
    assert.equal(summary.metricValues.sales_conversion_rate, null);
    assert.equal(summary.metricValues.total_recognized_revenue, null);

    const snaps = await syncWorkflowKpiSnapshots({
      instanceId: assigned.instance.id,
      tenantId: 'tenant_kpi_empty',
      metricValues: summary.metricValues,
    });
    assert.equal(snaps.length, 5);
    assert.ok(snaps.every((s) => s.currentValue === null));
    console.log('  ✓ 1. Empty dataset returns UNAVAILABLE with null KPIs (no fabricated zeroes)');
  }

  // 2. Partial dataset (leads without status, open opps without closed_status) -> PARTIAL_DATA
  {
    await upsertStandardEntities('tenant_kpi_partial', [
      { entityType: 'leads', provider: 'zoho_crm', providerRecordId: 'l1', payload: { company: 'Co 1' } },
      { entityType: 'leads', provider: 'zoho_crm', providerRecordId: 'l2', payload: { company: 'Co 2' } },
      {
        entityType: 'opportunities',
        provider: 'zoho_crm',
        providerRecordId: 'o1',
        currency: 'USD',
        payload: { deal_value: 100000, closed_status: 'open' },
      },
    ]);

    const summary = await computeWorkflowKpiMetricsForTenant({ tenantId: 'tenant_kpi_partial' });
    assert.equal(summary.dataClassification, 'PARTIAL_DATA');
    assert.equal(summary.metricValues.total_leads, 2);
    assert.equal(summary.metricValues.sqls, undefined);
    assert.equal(summary.derivedDetails.sqls, null);
    assert.equal(summary.metricValues.lead_qualification_rate, null);
    assert.equal(summary.metricValues.qualified_pipeline_value, 100000);
    assert.equal(summary.metricValues.sales_conversion_rate, null);
    assert.equal(summary.metricValues.total_recognized_revenue, null);
    console.log('  ✓ 2. Partial dataset preserves null for missing SQL/win-rate/revenue fields');
  }

  // 3. Populated dataset -> VERIFIED_ACTUALS & accurate snapshot persistence
  {
    const assigned = await assignWorkflowTemplateToTenant({
      actorScope: 'ADMIN',
      adminUserId: 'admin_kpi_test',
      templateId: seeded.template.id,
      tenantId: 'tenant_kpi_full',
    });
    assert.equal(assigned.ok, true);
    if (!assigned.ok) return;

    await upsertStandardEntities('tenant_kpi_full', [
      { entityType: 'leads', provider: 'hubspot', providerRecordId: 'fl1', payload: { lead_status: 'SQL Qualified' } },
      { entityType: 'leads', provider: 'hubspot', providerRecordId: 'fl2', payload: { lead_status: 'SQL' } },
      { entityType: 'leads', provider: 'hubspot', providerRecordId: 'fl3', payload: { lead_status: 'MQL' } },
      { entityType: 'leads', provider: 'hubspot', providerRecordId: 'fl4', payload: { lead_status: 'NEW' } },
      {
        entityType: 'opportunities',
        provider: 'hubspot',
        providerRecordId: 'fo1',
        currency: 'USD',
        payload: { deal_value: 120000, closed_status: 'won' },
      },
      {
        entityType: 'opportunities',
        provider: 'hubspot',
        providerRecordId: 'fo2',
        currency: 'USD',
        payload: { deal_value: 80000, closed_status: 'lost' },
      },
      {
        entityType: 'opportunities',
        provider: 'hubspot',
        providerRecordId: 'fo3',
        currency: 'USD',
        payload: { deal_value: 200000, closed_status: 'open' },
      },
      {
        entityType: 'revenue',
        provider: 'google_sheets',
        providerRecordId: 'fr1',
        currency: 'USD',
        payload: { recognized_revenue: 120000 },
      },
    ]);

    const summary = await computeWorkflowKpiMetricsForTenant({ tenantId: 'tenant_kpi_full' });
    assert.equal(summary.dataClassification, 'VERIFIED_ACTUALS');
    assert.equal(summary.derivedDetails.totalLeads, 4);
    assert.equal(summary.derivedDetails.sqls, 2);
    assert.equal(summary.derivedDetails.wonDeals, 1);
    assert.equal(summary.metricValues.total_leads, 4);
    assert.equal(summary.metricValues.lead_qualification_rate, 50); // 2/4 * 100
    assert.equal(summary.metricValues.qualified_pipeline_value, 400000); // 120k + 80k + 200k
    assert.equal(summary.metricValues.sales_conversion_rate, 50); // 1/2 * 100
    assert.equal(summary.metricValues.total_recognized_revenue, 120000);

    const snaps = await syncWorkflowKpiSnapshots({
      instanceId: assigned.instance.id,
      tenantId: 'tenant_kpi_full',
      metricValues: summary.metricValues,
    });
    assert.equal(snaps.length, 5);

    const detail = await getWorkflowInstanceDetail({
      instanceId: assigned.instance.id,
      actorScope: 'CUSTOMER',
      tenantId: 'tenant_kpi_full',
    });
    assert.ok(detail && detail.kpiSnapshots.length >= 5);
    assert.equal(detail.kpiSnapshots.find((s) => s.metricId === 'total_leads')?.currentValue, 4);
    assert.equal(detail.kpiSnapshots.find((s) => s.metricId === 'total_recognized_revenue')?.currentValue, 120000);

    // 7. Deterministic same-millisecond tie-breaking & rapid refresh regression tests
    const detailBeforeTie = await getWorkflowInstanceDetail({
      instanceId: assigned.instance.id,
      actorScope: 'CUSTOMER',
      tenantId: 'tenant_kpi_full',
    });
    const identicalTs = detailBeforeTie!.kpiSnapshots[0].capturedAt;

    // Force an identical capturedAt timestamp to simulate same-millisecond tie
    await syncWorkflowKpiSnapshots({
      instanceId: assigned.instance.id,
      tenantId: 'tenant_kpi_full',
      metricValues: { ...summary.metricValues, total_leads: 99 },
      capturedAtOverride: identicalTs,
    });
    await syncWorkflowKpiSnapshots({
      instanceId: assigned.instance.id,
      tenantId: 'tenant_kpi_full',
      metricValues: { ...summary.metricValues, total_leads: 123 },
      capturedAtOverride: identicalTs,
    });

    const detailAfterTie1 = await getWorkflowInstanceDetail({
      instanceId: assigned.instance.id,
      actorScope: 'CUSTOMER',
      tenantId: 'tenant_kpi_full',
    });
    const detailAfterTie2 = await getWorkflowInstanceDetail({
      instanceId: assigned.instance.id,
      actorScope: 'CUSTOMER',
      tenantId: 'tenant_kpi_full',
    });

    assert.equal(detailAfterTie1!.kpiSnapshots.find((s) => s.metricId === 'total_leads')?.currentValue, 123);
    assert.equal(detailAfterTie2!.kpiSnapshots.find((s) => s.metricId === 'total_leads')?.currentValue, 123);
    // Historical snapshots are preserved (initial null + populated 4 + 99 + 123 => 4*5 = 20 snapshots)
    const totalLeadsHistory = detailAfterTie1!.kpiSnapshots
      .filter((s) => s.metricId === 'total_leads')
      .map((s) => s.currentValue);
    assert.deepEqual(totalLeadsHistory, [123, 99, 4, null]);

    // Cross-tenant isolation check
    const crossTenantSnaps = await syncWorkflowKpiSnapshots({
      instanceId: assigned.instance.id,
      tenantId: 'attacker_other_tenant',
      metricValues: summary.metricValues,
    });
    assert.equal(crossTenantSnaps.length, 0);
    console.log('  ✓ 3, 6 & 7. Populated KPIs, same-ms tie-breaking, rapid refresh history, and tenant isolation');
  }

  // 4. Mixed currencies block summing pipeline/revenue
  {
    await upsertStandardEntities('tenant_kpi_mixed_curr', [
      { entityType: 'opportunities', provider: 'zoho_crm', providerRecordId: 'mc1', currency: 'USD', payload: { deal_value: 50000, closed_status: 'won' } },
      { entityType: 'opportunities', provider: 'zoho_crm', providerRecordId: 'mc2', currency: 'EUR', payload: { deal_value: 50000, closed_status: 'won' } },
    ]);
    const summary = await computeWorkflowKpiMetricsForTenant({ tenantId: 'tenant_kpi_mixed_curr' });
    assert.equal(summary.metricValues.qualified_pipeline_value, null);
    assert.equal(summary.metricValues.total_recognized_revenue, null);
    assert.equal(summary.dataClassification, 'PARTIAL_DATA');
    console.log('  ✓ 4. Mixed currencies prevent unsafe value summation');
  }

  // 5. Demo data classification
  {
    await upsertStandardEntities(VIHANA_DEMO_TENANT_ID, [
      { entityType: 'leads', provider: 'manual', providerRecordId: 'vd1', payload: { lead_status: 'SQL', dataClassification: 'DEMO_DATA' } },
    ]);
    const summary = await computeWorkflowKpiMetricsForTenant({ tenantId: VIHANA_DEMO_TENANT_ID });
    assert.equal(summary.dataClassification, 'DEMO_DATA');
    console.log('  ✓ 5. Demo data classified as DEMO_DATA');
  }

  console.log('=== ALL PHASE 7.1 WORKFLOW KPI SYNC TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
