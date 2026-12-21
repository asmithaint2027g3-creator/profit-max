import fs from 'node:fs';
import path from 'node:path';

let cachedConfig = null;

const REQUIRED_SECTIONS = [
  'agent_identity',
  'role',
  'objective',
  'context',
  'inputs',
  'tools',
  'workflow',
  'decision_rules',
  'guardrails',
  'output_schema',
  'success_criteria',
  'error_handling',
];

/**
 * Load and validate all 12 standardized sections of the Demand Discovery J2 Prompt JSON.
 * @param {string} [customPath]
 * @returns {Record<string, any>}
 */
export function loadDemandDiscoveryConfig(customPath) {
  if (cachedConfig && !customPath) return cachedConfig;
  const resolved =
    customPath || path.resolve(process.cwd(), 'agents', 'demand-discovery', 'demand-discovery-agent.json');
  const raw = fs.readFileSync(resolved, 'utf8');
  const parsed = JSON.parse(raw);

  for (const sec of REQUIRED_SECTIONS) {
    if (!(sec in parsed)) {
      throw new Error(`Invalid Demand Discovery J2 configuration: missing required section "${sec}".`);
    }
  }
  if (parsed.agent_identity?.agent_id !== 'pm_demand_discovery_icp_analyst') {
    throw new Error('Invalid Demand Discovery J2 configuration: unexpected agent_id.');
  }
  if (!customPath) cachedConfig = parsed;
  return parsed;
}
