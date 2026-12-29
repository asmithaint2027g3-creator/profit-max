/**
 * Validates authenticated tenant context, agent inputs, and agent outputs.
 */

/**
 * Enforces that tenantId comes from authenticated server-side context and never
 * accepts an untrusted client-supplied override.
 * @param {{ tenantId?: string }} context
 * @param {any} [input]
 * @returns {{ ok: boolean, tenantId: string | null, errorCode: string | null, errorMessage: string | null }}
 */
export function validateTenantContext(context, input = {}) {
  const ctxTenant = typeof context?.tenantId === 'string' ? context.tenantId.trim() : '';
  if (!ctxTenant) {
    return {
      ok: false,
      tenantId: null,
      errorCode: 'UNAUTHORIZED_TENANT',
      errorMessage: 'Authenticated server-side tenantId is required.',
    };
  }

  const bodyTenant = typeof input?.tenantId === 'string' ? input.tenantId.trim() : '';
  if (bodyTenant && bodyTenant !== ctxTenant) {
    return {
      ok: false,
      tenantId: null,
      errorCode: 'TENANT_ISOLATION_VIOLATION',
      errorMessage: 'Untrusted input tenantId does not match authenticated tenant context.',
    };
  }

  return { ok: true, tenantId: ctxTenant, errorCode: null, errorMessage: null };
}

/**
 * Validates an object against a lightweight JSON schema (`required` and top-level `properties` types).
 * @param {any} value
 * @param {{ required?: string[], properties?: Record<string, { type?: string | string[] }> }} schema
 * @param {string} [label]
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateAgainstSchema(value, schema, label = 'payload') {
  const errors = [];
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, errors: [`${label} must be a non-null object.`] };
  }

  const required = Array.isArray(schema?.required) ? schema.required : [];
  for (const key of required) {
    if (value[key] === undefined) {
      errors.push(`${label} is missing required field: ${key}`);
    }
  }

  const props = schema?.properties || {};
  for (const [key, def] of Object.entries(props)) {
    if (value[key] === undefined) continue;
    const expectedTypes = Array.isArray(def?.type) ? def.type : def?.type ? [def.type] : [];
    if (expectedTypes.length === 0) continue;

    const actualType = value[key] === null ? 'null' : Array.isArray(value[key]) ? 'array' : typeof value[key];
    if (!expectedTypes.includes(actualType)) {
      errors.push(`${label}.${key} expected ${expectedTypes.join('|')} but got ${actualType}`);
    }
  }

  return { ok: errors.length === 0, errors };
}
