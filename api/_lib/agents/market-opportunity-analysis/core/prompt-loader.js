import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_PROMPT_PATH = path.resolve(
  __dirname,
  '../../../../../agents/market-opportunity-analysis/market-opportunity-analysis-agent.json'
);

let cachedConfig = null;

/**
 * Loads and validates the version-controlled J1 Prompt Library definition
 * for the Market Opportunity Analysis Agent (Agent 02).
 */
export function loadMarketOpportunityPromptConfig(customPath) {
  const targetPath = customPath || DEFAULT_PROMPT_PATH;
  if (!customPath && cachedConfig) return cachedConfig;

  const raw = fs.readFileSync(targetPath, 'utf8');
  const parsed = JSON.parse(raw);

  if (parsed?.agent_id !== 'market_opportunity_analysis') {
    throw new Error('Invalid prompt config: agent_id must be market_opportunity_analysis.');
  }
  if (!parsed?.version || typeof parsed.system_prompt !== 'string' || !parsed.system_prompt.trim()) {
    throw new Error('Invalid prompt config: missing version or system_prompt.');
  }
  if (!parsed?.scoring_methodology?.weights) {
    throw new Error('Invalid prompt config: missing scoring_methodology.weights.');
  }

  if (!customPath) cachedConfig = parsed;
  return parsed;
}
