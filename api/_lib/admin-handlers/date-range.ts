export function getRangeBounds(
  range = '30d',
  fromParam?: string,
  toParam?: string
): { range: string; fromIso: string; toIso: string; prevFromIso: string; prevToIso: string } {
  const now = new Date();
  const toDate =
    toParam && !isNaN(Date.parse(toParam)) ? new Date(toParam) : now;
  let start = new Date(toDate);

  switch (range) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      break;
    case '7d':
      start.setDate(start.getDate() - 7);
      break;
    case '90d':
      start.setDate(start.getDate() - 90);
      break;
    case 'custom':
      if (fromParam && !isNaN(Date.parse(fromParam))) {
        start = new Date(fromParam);
      } else {
        start.setDate(start.getDate() - 30);
      }
      break;
    case '30d':
    default:
      start.setDate(start.getDate() - 30);
      break;
  }

  const durationMs = Math.max(60_000, toDate.getTime() - start.getTime());
  const prevTo = new Date(start.getTime());
  const prevFrom = new Date(start.getTime() - durationMs);

  return {
    range,
    fromIso: start.toISOString(),
    toIso: toDate.toISOString(),
    prevFromIso: prevFrom.toISOString(),
    prevToIso: prevTo.toISOString(),
  };
}

export function buildDateFilter(fromIso: string, toIso: string, column = 'created_at'): string {
  return `${column}=gte.${encodeURIComponent(fromIso)}&${column}=lte.${encodeURIComponent(toIso)}`;
}
