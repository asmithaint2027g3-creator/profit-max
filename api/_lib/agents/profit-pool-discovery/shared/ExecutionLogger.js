/**
 * Structured non-secret execution logger for Profit Pool Discovery agents and activities.
 */
export function createExecutionLogger({ workflowId = null, executionId = null, tenantId = null, sink = null } = {}) {
  const entries = [];

  function record(level, event, details = {}) {
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      event,
      workflowId,
      executionId,
      tenantId,
      ...details,
    };
    entries.push(entry);
    if (typeof sink === 'function') {
      sink(entry);
    }
    return entry;
  }

  return {
    info: (event, details) => record('INFO', event, details),
    warn: (event, details) => record('WARN', event, details),
    error: (event, details) => record('ERROR', event, details),
    getEntries: () => [...entries],
  };
}
