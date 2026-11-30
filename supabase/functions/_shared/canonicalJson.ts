// ProfitMachines Edge Functions - RFC 8785 Canonical JSON Stringifier & Hasher
// Workspace: D:\profit-vector--main\supabase\functions\_shared\canonicalJson.ts

export function canonicalJsonStringify(val: unknown): string {
  if (val === null || val === undefined) {
    return 'null';
  }

  if (typeof val === 'boolean' || typeof val === 'number') {
    if (typeof val === 'number' && !Number.isFinite(val)) {
      return 'null';
    }
    return JSON.stringify(val);
  }

  if (typeof val === 'string') {
    return JSON.stringify(val);
  }

  if (Array.isArray(val)) {
    const items = val.map((item) => {
      if (item === undefined || typeof item === 'function' || typeof item === 'symbol') {
        return 'null';
      }
      return canonicalJsonStringify(item);
    });
    return `[${items.join(',')}]`;
  }

  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    const sortedKeys = Object.keys(obj).sort((a, b) => {
      // Lexicographic Unicode code point comparison
      if (a < b) return -1;
      if (a > b) return 1;
      return 0;
    });

    const entries: string[] = [];
    for (const key of sortedKeys) {
      const v = obj[key];
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') {
        continue;
      }
      entries.push(`${JSON.stringify(key)}:${canonicalJsonStringify(v)}`);
    }
    return `{${entries.join(',')}}`;
  }

  return 'null';
}

export async function computeSha256Hex(content: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(content);
  const hashBuf = await crypto.subtle.digest('SHA-256', data);
  const hashArr = Array.from(new Uint8Array(hashBuf));
  return hashArr.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function computeCanonicalHash(val: unknown): Promise<string> {
  const canonical = canonicalJsonStringify(val);
  return computeSha256Hex(canonical);
}
