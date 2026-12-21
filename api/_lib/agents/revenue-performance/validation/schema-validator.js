const ISO_DATE_TIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

/**
 * Validate an output payload against the Draft-07 output_schema in J2.
 * @param {unknown} node
 * @param {Record<string, any>} schema
 * @param {string} [pathStr='$']
 */
export function validateSchemaNode(node, schema, pathStr = '$') {
  const types = Array.isArray(schema.type) ? schema.type : schema.type ? [schema.type] : [];
  if (types.length > 0) {
    const actualType = node === null ? 'null' : Array.isArray(node) ? 'array' : typeof node;
    if (!types.includes(actualType)) {
      throw new Error(`${pathStr}: expected ${types.join('|')}, got ${actualType}`);
    }
  }
  if (schema.const !== undefined && node !== schema.const) {
    throw new Error(`${pathStr}: expected const ${String(schema.const)}`);
  }
  if (Array.isArray(schema.enum) && !schema.enum.includes(node)) {
    throw new Error(`${pathStr}: invalid enum value "${String(node)}"`);
  }
  if (typeof node === 'string') {
    if (typeof schema.minLength === 'number' && node.length < schema.minLength) {
      throw new Error(`${pathStr}: string length below minLength ${schema.minLength}`);
    }
    if (schema.format === 'date-time') {
      if (!ISO_DATE_TIME_RE.test(node) || Number.isNaN(Date.parse(node))) {
        throw new Error(`${pathStr}: invalid ISO-8601 date-time "${node}"`);
      }
    }
  }
  if (Array.isArray(node) && typeof schema.minItems === 'number' && node.length < schema.minItems) {
    throw new Error(`${pathStr}: array length below minItems ${schema.minItems}`);
  }
  if (node !== null && typeof node === 'object' && !Array.isArray(node)) {
    const obj = node;
    for (const req of schema.required || []) {
      if (!(req in obj)) throw new Error(`${pathStr}: missing required property "${req}"`);
    }
    if (schema.additionalProperties === false && schema.properties) {
      for (const k of Object.keys(obj)) {
        if (!(k in schema.properties)) {
          throw new Error(`${pathStr}: unexpected property "${k}"`);
        }
      }
    }
    for (const [k, propSchema] of Object.entries(schema.properties || {})) {
      if (k in obj) validateSchemaNode(obj[k], propSchema, `${pathStr}.${k}`);
    }
  }
  if (schema.type === 'array' && Array.isArray(node) && schema.items) {
    node.forEach((item, idx) => validateSchemaNode(item, schema.items, `${pathStr}[${idx}]`));
  }
  if (Array.isArray(schema.allOf)) {
    for (const rule of schema.allOf) {
      if (rule.if && rule.then) {
        let matches = true;
        try {
          validateSchemaNode(node, rule.if, pathStr);
        } catch {
          matches = false;
        }
        if (matches) validateSchemaNode(node, rule.then, pathStr);
      }
    }
  }
}
