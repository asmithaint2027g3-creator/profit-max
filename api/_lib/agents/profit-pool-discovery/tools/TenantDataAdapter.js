/**
 * Tenant-Scoped Business Data Adapter for Profit Pool Discovery (A6, A7).
 * Wraps `standardBusinessModel.listStandardEntities` or injected `context.toolConfig.listEntities`.
 * Strictly enforces authenticated `tenantId` isolation.
 */

async function resolveListEntitiesFn(toolConfig) {
  if (typeof toolConfig?.listEntities === 'function') {
    return toolConfig.listEntities;
  }
  try {
    const mod = await import('../../../customer-handlers/standardBusinessModel.js');
    if (typeof mod?.listStandardEntities === 'function') {
      return mod.listStandardEntities;
    }
  } catch {
    // Fallback for tsx direct TypeScript execution
  }
  try {
    const mod = await import('../../../customer-handlers/standardBusinessModel.ts');
    if (typeof mod?.listStandardEntities === 'function') {
      return mod.listStandardEntities;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Fetches tenant-scoped entities for the requested entity types.
 * @param {string} tenantId
 * @param {string[]} entityTypes
 * @param {{ toolConfig?: any }} [options]
 */
export async function fetchTenantEntities(tenantId, entityTypes, options = {}) {
  if (!tenantId || typeof tenantId !== 'string' || !tenantId.trim()) {
    return {
      ok: false,
      status: 'FAILED',
      errorCode: 'UNAUTHORIZED_TENANT',
      recordsByType: {},
      totalRecords: 0,
      providersDetected: [],
    };
  }

  const listFn = await resolveListEntitiesFn(options.toolConfig);
  if (!listFn) {
    return {
      ok: false,
      status: 'UNAVAILABLE',
      errorCode: 'TENANT_STORE_UNAVAILABLE',
      recordsByType: {},
      totalRecords: 0,
      providersDetected: [],
    };
  }

  const recordsByType = {};
  const providersSet = new Set();
  let totalRecords = 0;

  for (const entityType of entityTypes) {
    try {
      const rows = await listFn(tenantId.trim(), entityType);
      const list = Array.isArray(rows) ? rows : [];
      recordsByType[entityType] = list;
      totalRecords += list.length;
      for (const row of list) {
        if (row?.provider) providersSet.add(String(row.provider));
      }
    } catch {
      recordsByType[entityType] = [];
    }
  }

  return {
    ok: true,
    status: totalRecords > 0 ? 'CONNECTED' : 'UNAVAILABLE',
    errorCode: null,
    recordsByType,
    totalRecords,
    providersDetected: Array.from(providersSet),
  };
}
