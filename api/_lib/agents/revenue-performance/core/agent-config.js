import fs from 'node:fs';
import path from 'node:path';

let cachedAgentConfig = null;

const REQUIRED_SECTIONS = [
  'agent_identity',
  'role',
  'objective',
  'business_context',
  'input_definition',
  'input_validation',
  'analytical_tasks',
  'decision_rules',
  'guardrails',
  'output_schema',
  'success_criteria',
  'error_handling',
];

/**
 * Load and validate all 12 sections of the J2 Prompt JSON specification once per runtime.
 * @param {string} [customPath]
 * @returns {Record<string, any>}
 */
export function loadRevenueAgentConfig(customPath) {
  if (cachedAgentConfig && !customPath) return cachedAgentConfig;
  const resolved =
    customPath || path.resolve(process.cwd(), 'agents', 'revenue-performance', 'revenue-performance-agent.json');
  const raw = fs.readFileSync(resolved, 'utf8');
  const parsed = JSON.parse(raw);

  for (const sec of REQUIRED_SECTIONS) {
    if (!(sec in parsed)) {
      throw new Error(`Invalid J2 configuration: missing required section "${sec}".`);
    }
  }
  if (!customPath) cachedAgentConfig = parsed;
  return parsed;
}
