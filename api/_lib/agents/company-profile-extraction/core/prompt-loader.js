import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_PROMPT_PATH = path.resolve(
  __dirname,
  '../../../../../agents/company-profile-extraction/company-profile-extraction-agent.json'
);

let cachedConfig = null;

/**
 * Loads and validates the version-controlled J1 Prompt Library definition
 * for the Company Profile Extraction Agent.
 */
export function loadCompanyProfilePromptConfig(customPath) {
  const targetPath = customPath || DEFAULT_PROMPT_PATH;
  if (!customPath && cachedConfig) return cachedConfig;

  const raw = fs.readFileSync(targetPath, 'utf8');
  const parsed = JSON.parse(raw);

  if (parsed?.agent_id !== 'company_profile_extraction') {
    throw new Error('Invalid prompt config: agent_id must be company_profile_extraction.');
  }
  if (!parsed?.version || typeof parsed.system_prompt !== 'string' || !parsed.system_prompt.trim()) {
    throw new Error('Invalid prompt config: missing version or system_prompt.');
  }
  if (!parsed?.output_schema?.required || !Array.isArray(parsed.output_schema.required)) {
    throw new Error('Invalid prompt config: missing output_schema.required.');
  }

  if (!customPath) cachedConfig = parsed;
  return parsed;
}
