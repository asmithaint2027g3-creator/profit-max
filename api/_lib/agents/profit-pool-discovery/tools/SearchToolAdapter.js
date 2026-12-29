/**
 * Authorised Public Search Tool Adapter for Profit Pool Discovery (A3, A5, A6).
 * Uses only configured & authorised providers (`google_cse` or `brave`), or injected
 * `context.toolConfig.searchProvider`. Never fabricates search results when unconfigured.
 */

export function getSearchProviderStatus(env = process.env, toolConfig = {}) {
  if (typeof toolConfig?.searchFn === 'function') {
    return { configured: true, provider: toolConfig.providerName || 'custom_authorised' };
  }

  const provider = String(env.SEARCH_PROVIDER || env.LINKEDIN_B2B_PROVIDER || 'none')
    .trim()
    .toLowerCase();
  const googleKey = String(env.GOOGLE_SEARCH_API_KEY || '').trim();
  const googleCx = String(env.GOOGLE_SEARCH_ENGINE_ID || '').trim();
  const braveKey = String(env.BRAVE_SEARCH_API_KEY || '').trim();

  if (provider === 'google_cse' && googleKey && googleCx) {
    return { configured: true, provider: 'google_cse', googleKey, googleCx };
  }
  if (provider === 'brave' && braveKey) {
    return { configured: true, provider: 'brave', braveKey };
  }

  return {
    configured: false,
    provider: 'none',
    message:
      'No authorised public search provider is configured. Set SEARCH_PROVIDER=google_cse (GOOGLE_SEARCH_API_KEY, GOOGLE_SEARCH_ENGINE_ID) or SEARCH_PROVIDER=brave (BRAVE_SEARCH_API_KEY).',
  };
}

/**
 * Executes a bounded public web search query using an authorised provider.
 * @param {string} query
 * @param {{ env?: Record<string, string | undefined>, toolConfig?: any, fetchImpl?: typeof fetch, limit?: number }} [options]
 */
export async function executeAuthorisedSearch(query, options = {}) {
  const env = options.env || process.env;
  const toolConfig = options.toolConfig || {};
  const limit = Math.min(10, Math.max(1, Number(options.limit) || 5));
  const status = getSearchProviderStatus(env, toolConfig);

  if (!status.configured) {
    return {
      ok: false,
      configured: false,
      status: 'UNAVAILABLE',
      provider: 'none',
      results: [],
      message: status.message,
    };
  }

  if (typeof toolConfig.searchFn === 'function') {
    const rawResults = await toolConfig.searchFn(query, { limit });
    const results = (Array.isArray(rawResults) ? rawResults : []).slice(0, limit).map((item) => ({
      title: String(item.title || ''),
      url: String(item.url || ''),
      snippet: String(item.snippet || ''),
      retrievedAt: item.retrievedAt || new Date().toISOString(),
    }));
    return {
      ok: true,
      configured: true,
      status: 'COMPLETED',
      provider: status.provider,
      results,
      message: null,
    };
  }

  const fetchFn = options.fetchImpl || globalThis.fetch;
  if (typeof fetchFn !== 'function') {
    return {
      ok: false,
      configured: true,
      status: 'UNAVAILABLE',
      provider: status.provider,
      results: [],
      message: 'Fetch API is unavailable in the current runtime.',
    };
  }

  try {
    const retrievedAt = new Date().toISOString();
    if (status.provider === 'google_cse') {
      const url = new URL('https://www.googleapis.com/customsearch/v1');
      url.searchParams.set('key', status.googleKey);
      url.searchParams.set('cx', status.googleCx);
      url.searchParams.set('q', query);
      url.searchParams.set('num', String(limit));

      const res = await fetchFn(url.toString());
      if (!res || !res.ok) {
        return {
          ok: false,
          configured: true,
          status: 'FAILED',
          provider: 'google_cse',
          results: [],
          message: `Google CSE request failed with HTTP ${res?.status || 502}.`,
        };
      }
      const json = await res.json();
      const items = Array.isArray(json?.items) ? json.items : [];
      return {
        ok: true,
        configured: true,
        status: 'COMPLETED',
        provider: 'google_cse',
        results: items.map((item) => ({
          title: String(item.title || ''),
          url: String(item.link || ''),
          snippet: String(item.snippet || ''),
          retrievedAt,
        })),
        message: null,
      };
    }

    const url = new URL('https://api.search.brave.com/res/v1/web/search');
    url.searchParams.set('q', query);
    url.searchParams.set('count', String(limit));

    const res = await fetchFn(url.toString(), {
      headers: {
        Accept: 'application/json',
        'X-Subscription-Token': status.braveKey,
      },
    });
    if (!res || !res.ok) {
      return {
        ok: false,
        configured: true,
        status: 'FAILED',
        provider: 'brave',
        results: [],
        message: `Brave Search request failed with HTTP ${res?.status || 502}.`,
      };
    }
    const json = await res.json();
    const items = Array.isArray(json?.web?.results) ? json.web.results : [];
    return {
      ok: true,
      configured: true,
      status: 'COMPLETED',
      provider: 'brave',
      results: items.map((item) => ({
        title: String(item.title || ''),
        url: String(item.url || ''),
        snippet: String(item.description || ''),
        retrievedAt,
      })),
      message: null,
    };
  } catch {
    return {
      ok: false,
      configured: true,
      status: 'FAILED',
      provider: status.provider,
      results: [],
      message: 'Authorised search request failed.',
    };
  }
}
