import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_CONFIGS_DIR = path.resolve(__dirname, '../configs');

export const MANDATORY_TEMPLATE_FIELDS = Object.freeze([
  'agent_id',
  'agent_name',
  'domain',
  'role',
  'objective',
  'context',
  'inputs',
  'tools',
  'workflow',
  'decision_rules',
  'guardrails',
  'output_format',
  'success_criteria',
  'error_handling',
]);

export const MANDATORY_TECHNICAL_FIELDS = Object.freeze([
  'activities',
  'activity_classifications',
  'execution_methods',
  'activity_dependencies',
  'input_schema',
  'output_schema',
  'evidence_requirements',
  'validation_rules',
]);

const CONFIG_FILENAME_MAP = Object.freeze({
  A1: 'A1-company-profile-extraction.json',
  A2: 'A2-market-opportunity-analysis.json',
  A3: 'A3-market-research-intelligence.json',
  A4: 'A4-tam-sam-som-estimation.json',
  A5: 'A5-competitive-intelligence.json',
  A6: 'A6-demand-signal-analysis.json',
  A7: 'A7-icp-definition.json',
  A8: 'A8-profit-pool-prioritisation.json',
});

/**
 * Validates a parsed agent JSON configuration against all mandatory template and technical fields.
 * @param {any} config
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateAgentConfig(config) {
  const errors = [];
  if (!config || typeof config !== 'object') {
    return { ok: false, errors: ['Config must be a non-null JSON object.'] };
  }

  for (const field of [...MANDATORY_TEMPLATE_FIELDS, ...MANDATORY_TECHNICAL_FIELDS]) {
    if (config[field] === undefined || config[field] === null) {
      errors.push(`Missing mandatory field: ${field}`);
    }
  }

  if (!Array.isArray(config.activities) || config.activities.length === 0) {
    errors.push('activities must be a non-empty array.');
  } else {
    for (const act of config.activities) {
      if (!act?.activity_id || !act?.activity_name || !act?.objective) {
        errors.push(`Invalid activity entry in ${config.agent_id || 'unknown'}: missing activity_id, activity_name, or objective.`);
      } else {
        if (!config.activity_classifications?.[act.activity_id]) {
          errors.push(`Missing activity_classifications entry for ${act.activity_id}`);
        }
        if (!config.execution_methods?.[act.activity_id]) {
          errors.push(`Missing execution_methods entry for ${act.activity_id}`);
        }
        if (!Array.isArray(config.activity_dependencies?.[act.activity_id])) {
          errors.push(`Missing activity_dependencies array for ${act.activity_id}`);
        }
      }
    }
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Loads and validates a single agent JSON configuration by canonical ID (A1..A8).
 * @param {string} agentId
 * @param {{ configsDir?: string }} [options]
 */
export function loadAgentConfig(agentId, options = {}) {
  const normalized = String(agentId || '').trim().toUpperCase();
  const fileName = CONFIG_FILENAME_MAP[normalized];
  if (!fileName) {
    throw new Error(`Unknown Profit Pool agent ID: ${agentId}`);
  }
  const configsDir = options.configsDir || DEFAULT_CONFIGS_DIR;
  const fullPath = path.join(configsDir, fileName);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const parsed = JSON.parse(raw);
  const validation = validateAgentConfig(parsed);
  if (!validation.ok) {
    throw new Error(`Invalid agent config ${fileName}: ${validation.errors.join('; ')}`);
  }
  return parsed;
}

/**
 * Loads and validates all eight (A1..A8) Profit Pool Discovery JSON configurations.
 * @param {{ configsDir?: string }} [options]
 * @returns {Record<string, any>}
 */
export function loadAllAgentConfigs(options = {}) {
  const configs = {};
  for (const agentId of Object.keys(CONFIG_FILENAME_MAP)) {
    configs[agentId] = loadAgentConfig(agentId, options);
  }
  return configs;
}
