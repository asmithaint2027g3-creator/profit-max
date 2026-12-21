import assert from 'node:assert/strict';
import { loadRevenueAgentConfig } from '../core/agent-config.js';
import { isValidIsoCalendarDate } from '../utils/date-utils.js';
import { AgentValidationError } from '../utils/error-handler.js';
import { validateAgentInput } from '../validation/input-validator.js';
import { assertFiniteOrNull, validateCanonicalKpiIntegrity } from '../validation/kpi-validator.js';
import { validateSchemaNode } from '../validation/schema-validator.js';

// 1. Calendar date validation
assert.equal(isValidIsoCalendarDate('2026-02-28'), true);
assert.equal(isValidIsoCalendarDate('2026-02-30'), false, 'Impossible calendar date 2026-02-30 must fail');
assert.equal(isValidIsoCalendarDate('2026-13-01'), false, 'Invalid month 13 must fail');

// 2. Input validation
assert.throws(
  () =>
    validateAgentInput({
      tenantId: 't1',
      currency: 'USD',
      reportingPeriod: { preset: 'custom', label: 'Bad', startDate: '2026-02-30', endDate: '2026-03-01', previousLabel: null },
      analytics: { current: {}, snapshot: {}, cohort: {} },
    }),
  (e) => e instanceof AgentValidationError && e.status === 400
);

// 3. Finite number & KPI integrity
assert.equal(assertFiniteOrNull(null, 'x'), null);
assert.throws(() => assertFiniteOrNull(Number.NaN, 'x'), (e) => e instanceof AgentValidationError);
assert.throws(
  () => validateCanonicalKpiIntegrity([{ metricId: 'total_revenue', metricType: 'SNAPSHOT', value: 1, status: 'CALCULATED' }]),
  /Canonical metricType mismatch/
);

// 4. Schema validator date-time format
const cfg = loadRevenueAgentConfig();
assert.throws(
  () => validateSchemaNode('not-a-datetime', cfg.output_schema.properties.generatedAt, '$.generatedAt'),
  /invalid ISO-8601 date-time/
);

console.log('PASS: validation.test.js (calendar dates, input, KPI integrity & schema date-time)');
