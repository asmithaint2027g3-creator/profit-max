import { loadAllAgentConfigs } from './AgentConfigLoader.js';

const CANONICAL_AGENTS = Object.freeze({
  A1: { canonicalId: 'A1', aliases: ['company_profile_extraction', 'agent_01'], configFile: 'A1-company-profile-extraction.json' },
  A2: { canonicalId: 'A2', aliases: ['market_opportunity_analysis', 'agent_02'], configFile: 'A2-market-opportunity-analysis.json' },
  A3: { canonicalId: 'A3', aliases: ['market_research_intelligence'], configFile: 'A3-market-research-intelligence.json' },
  A4: { canonicalId: 'A4', aliases: ['tam_sam_som_estimation'], configFile: 'A4-tam-sam-som-estimation.json' },
  A5: { canonicalId: 'A5', aliases: ['competitive_intelligence'], configFile: 'A5-competitive-intelligence.json' },
  A6: { canonicalId: 'A6', aliases: ['demand_signal_analysis'], configFile: 'A6-demand-signal-analysis.json' },
  A7: { canonicalId: 'A7', aliases: ['icp_definition', 'agent_03'], configFile: 'A7-icp-definition.json' },
  A8: { canonicalId: 'A8', aliases: ['profit_pool_prioritisation'], configFile: 'A8-profit-pool-prioritisation.json' },
});

/**
 * Resolves any canonical ID (A1..A8) or legacy alias (e.g. 'icp_definition', 'agent_03')
 * to its canonical agent ID.
 * @param {string} idOrAlias
 * @returns {string | null}
 */
export function resolveCanonicalAgentId(idOrAlias) {
  if (!idOrAlias || typeof idOrAlias !== 'string') return null;
  const trimmed = idOrAlias.trim();
  const upper = trimmed.toUpperCase();
  if (CANONICAL_AGENTS[upper]) return upper;

  const lower = trimmed.toLowerCase();
  for (const entry of Object.values(CANONICAL_AGENTS)) {
    if (entry.aliases.includes(lower)) return entry.canonicalId;
  }
  return null;
}

/**
 * Builds the canonical Agent & 49-Activity Registry from validated JSON configurations.
 * @param {{ configsDir?: string }} [options]
 */
export function createAgentRegistry(options = {}) {
  const configs = loadAllAgentConfigs(options);
  const agentsById = new Map();
  const activitiesById = new Map();

  for (const [agentId, config] of Object.entries(configs)) {
    agentsById.set(agentId, config);
    for (const activity of config.activities) {
      activitiesById.set(activity.activity_id, {
        agentId,
        agentName: config.agent_name,
        ...activity,
        classification: config.activity_classifications[activity.activity_id],
        executionMethod: config.execution_methods[activity.activity_id],
        dependencies: config.activity_dependencies[activity.activity_id] || [],
      });
    }
  }

  return {
    listAgents() {
      return Array.from(agentsById.values());
    },
    getAgent(idOrAlias) {
      const canonicalId = resolveCanonicalAgentId(idOrAlias);
      return canonicalId ? agentsById.get(canonicalId) || null : null;
    },
    listActivities(agentId) {
      if (agentId) {
        const canonicalId = resolveCanonicalAgentId(agentId);
        const agent = canonicalId ? agentsById.get(canonicalId) : null;
        return agent
          ? agent.activities.map((a) => activitiesById.get(a.activity_id))
          : [];
      }
      return Array.from(activitiesById.values());
    },
    getActivity(activityId) {
      return activitiesById.get(String(activityId || '').trim().toUpperCase()) || null;
    },
  };
}
