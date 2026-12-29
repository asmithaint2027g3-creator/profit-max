import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

const DEFAULT_TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;
const MAX_HTML_BYTES = 512 * 1024;
const MAX_PAGES = 2;
const MAX_TEXT_CHARS = 12000;
const MIN_USEFUL_CHARS = 80;

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata.goog',
]);

function isPrivateOrReservedIpv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true; // 0.0.0.0/8, 10.0.0.0/8, 127.0.0.0/8
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isPrivateOrReservedIp(rawIp) {
  const ip = String(rawIp || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  const version = net.isIP(ip);
  if (version === 4) return isPrivateOrReservedIpv4(ip);
  if (version === 6) {
    if (ip === '::' || ip === '::1') return true;
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // ULA fc00::/7
    if (ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) return true; // fe80::/10
    if (ip.startsWith('::ffff:')) {
      return isPrivateOrReservedIpv4(ip.slice('::ffff:'.length));
    }
    return false;
  }
  return true;
}

/**
 * Creates a deterministic Node.js `lookup` function pinned to a single validated public IP.
 * Prevents DNS rebinding (TOCTOU) by ensuring the outbound socket never performs a second DNS lookup.
 */
export function createPinnedLookup(expectedHostname, pinnedAddress) {
  const cleanHost = String(expectedHostname || '').toLowerCase();
  const cleanIp = String(pinnedAddress || '').trim().replace(/^\[|\]$/g, '');
  const family = net.isIP(cleanIp);
  if (!family || isPrivateOrReservedIp(cleanIp)) {
    throw new Error('Cannot create pinned lookup for non-public or invalid IP.');
  }

  return function pinnedLookup(hostname, options, callback) {
    let opts = options;
    let cb = callback;
    if (typeof opts === 'function') {
      cb = opts;
      opts = {};
    }
    if (String(hostname || '').toLowerCase() !== cleanHost) {
      return cb(new Error(`Pinned lookup hostname mismatch: ${hostname}`));
    }
    if (opts && opts.all) {
      return cb(null, [{ address: cleanIp, family }]);
    }
    return cb(null, cleanIp, family);
  };
}

/**
 * Validates a user-supplied URL for protocol safety, SSRF protection, and resolves a pinned public IP.
 * @param {string} rawUrl
 * @param {{ dnsLookup?: (hostname: string, opts: any) => Promise<Array<{ address: string }>> }} [options]
 */
export async function validatePublicWebsiteUrl(rawUrl, options = {}) {
  const input = String(rawUrl || '').trim();
  if (!input || input.length > 2048) {
    return { ok: false, errorCode: 'INVALID_URL', errorMessage: 'Please enter a valid company website URL.' };
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return { ok: false, errorCode: 'INVALID_URL', errorMessage: 'Malformed URL. Include https:// or http://.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, errorCode: 'INVALID_URL', errorMessage: 'Only http:// and https:// URLs are supported.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, errorCode: 'SSRF_BLOCKED', errorMessage: 'URLs with embedded credentials are not allowed.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return { ok: false, errorCode: 'SSRF_BLOCKED', errorMessage: 'Private or internal hostnames are blocked.' };
  }

  const bareHost = host.replace(/^\[|\]$/g, '');
  if (net.isIP(bareHost)) {
    if (isPrivateOrReservedIp(bareHost)) {
      return { ok: false, errorCode: 'SSRF_BLOCKED', errorMessage: 'Private or reserved IP addresses are blocked.' };
    }
    return {
      ok: true,
      normalizedUrl: parsed.toString(),
      origin: parsed.origin,
      hostname: host,
      pinnedIp: bareHost,
    };
  }

  const lookupFn = options.dnsLookup || ((hostname) => dns.lookup(hostname, { all: true }));
  let pinnedIp = null;
  try {
    const records = await lookupFn(host, { all: true });
    if (!Array.isArray(records) || records.length === 0) {
      return { ok: false, errorCode: 'WEBSITE_INACCESSIBLE', errorMessage: 'Website hostname could not be resolved.' };
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return { ok: false, errorCode: 'SSRF_BLOCKED', errorMessage: 'Hostname resolves to a restricted network address.' };
      }
      if (!pinnedIp) pinnedIp = String(rec.address).trim();
    }
  } catch {
    return { ok: false, errorCode: 'WEBSITE_INACCESSIBLE', errorMessage: 'Unable to resolve website hostname.' };
  }

  if (!pinnedIp || isPrivateOrReservedIp(pinnedIp)) {
    return { ok: false, errorCode: 'SSRF_BLOCKED', errorMessage: 'Failed to pin a validated public IP address.' };
  }

  return {
    ok: true,
    normalizedUrl: parsed.toString(),
    origin: parsed.origin,
    hostname: host,
    pinnedIp,
  };
}

function decodeBasicEntities(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function extractReadableTextFromHtml(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);

  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ');

  const cleanText = decodeBasicEntities(stripped).replace(/\s+/g, ' ').trim();
  const title = titleMatch ? decodeBasicEntities(titleMatch[1]).replace(/\s+/g, ' ').trim() : '';
  const metaDescription = descMatch ? decodeBasicEntities(descMatch[1]).replace(/\s+/g, ' ').trim() : '';

  return {
    title,
    metaDescription,
    text: cleanText.slice(0, MAX_TEXT_CHARS),
  };
}

/**
 * Executes a single HTTP/HTTPS GET using Node's native request + pinned IP lookup,
 * preserving TLS SNI/certificate hostname verification and Host header.
 */
function performPinnedNodeRequest(targetUrl, { hostname, pinnedIp, timeoutMs, requestImpl }) {
  return new Promise((resolve) => {
    const parsed = new URL(targetUrl);
    const isHttps = parsed.protocol === 'https:';
    const transport = requestImpl || (isHttps ? https.request : http.request);

    let pinnedLookup;
    try {
      pinnedLookup = createPinnedLookup(hostname, pinnedIp);
    } catch {
      return resolve({
        ok: false,
        errorCode: 'SSRF_BLOCKED',
        errorMessage: 'Failed to pin validated public IP for outbound connection.',
      });
    }

    const reqOptions = {
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      port: parsed.port || undefined,
      path: `${parsed.pathname}${parsed.search}`,
      method: 'GET',
      lookup: pinnedLookup,
      headers: {
        Host: parsed.host,
        'User-Agent': 'ProfitMachines-CompanyProfileAgent/1.0',
        Accept: 'text/html,application/xhtml+xml;q=0.9,text/plain;q=0.8',
      },
      ...(isHttps ? { servername: parsed.hostname, rejectUnauthorized: true } : {}),
    };

    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };

    const req = transport(reqOptions, (res) => {
      const status = res.statusCode || 0;
      const location = res.headers?.location
        ? Array.isArray(res.headers.location)
          ? res.headers.location[0]
          : res.headers.location
        : null;
      const contentType = String(res.headers?.['content-type'] || '').toLowerCase();

      if (status >= 300 && status < 400) {
        res.resume();
        return finish({ ok: true, status, location, contentType, body: '' });
      }

      const chunks = [];
      let totalBytes = 0;
      res.on('data', (chunk) => {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        if (totalBytes < MAX_HTML_BYTES) {
          const remaining = MAX_HTML_BYTES - totalBytes;
          chunks.push(buf.subarray(0, remaining));
        }
        totalBytes += buf.length;
        if (totalBytes >= MAX_HTML_BYTES) {
          res.destroy();
          finish({
            ok: true,
            status,
            location: null,
            contentType,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        }
      });
      res.on('end', () => {
        finish({
          ok: true,
          status,
          location: null,
          contentType,
          body: Buffer.concat(chunks).toString('utf8'),
        });
      });
      res.on('error', () => {
        finish({ ok: false, errorCode: 'WEBSITE_INACCESSIBLE', errorMessage: 'Error reading website response.' });
      });
    });

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('TIMEOUT'));
      finish({ ok: false, errorCode: 'WEBSITE_INACCESSIBLE', errorMessage: 'Website request timed out.' });
    });

    req.on('error', () => {
      finish({ ok: false, errorCode: 'WEBSITE_INACCESSIBLE', errorMessage: 'Unable to connect to the website.' });
    });

    req.end();
  });
}

async function fetchWithSafeRedirects(startUrl, { fetchImpl, requestImpl, dnsLookup, timeoutMs }) {
  let currentUrl = startUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const check = await validatePublicWebsiteUrl(currentUrl, { dnsLookup });
    if (!check.ok) return check;

    let status = 0;
    let location = null;
    let contentType = '';
    let rawBody = '';

    if (typeof fetchImpl === 'function') {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      let res;
      try {
        res = await fetchImpl(check.normalizedUrl, {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent': 'ProfitMachines-CompanyProfileAgent/1.0',
            Accept: 'text/html,application/xhtml+xml;q=0.9,text/plain;q=0.8',
          },
          signal: controller.signal,
        });
      } catch (err) {
        const isTimeout = err instanceof Error && err.name === 'AbortError';
        return {
          ok: false,
          errorCode: 'WEBSITE_INACCESSIBLE',
          errorMessage: isTimeout ? 'Website request timed out.' : 'Unable to connect to the website.',
        };
      } finally {
        clearTimeout(timer);
      }
      status = res.status;
      location = res.headers?.get?.('location') || null;
      contentType = String(res.headers?.get?.('content-type') || '').toLowerCase();
      if (status >= 200 && status < 300) {
        rawBody = (await res.text()).slice(0, MAX_HTML_BYTES);
      }
    } else {
      const nodeRes = await performPinnedNodeRequest(check.normalizedUrl, {
        hostname: check.hostname,
        pinnedIp: check.pinnedIp,
        timeoutMs,
        requestImpl,
      });
      if (!nodeRes.ok) return nodeRes;
      status = nodeRes.status;
      location = nodeRes.location;
      contentType = nodeRes.contentType;
      rawBody = nodeRes.body;
    }

    if (status >= 300 && status < 400) {
      if (!location) {
        return { ok: false, errorCode: 'WEBSITE_INACCESSIBLE', errorMessage: 'Website returned an invalid redirect.' };
      }
      currentUrl = new URL(location, check.normalizedUrl).toString();
      continue;
    }

    if (status < 200 || status >= 300) {
      return {
        ok: false,
        errorCode: 'WEBSITE_INACCESSIBLE',
        errorMessage: `Website returned HTTP ${status}.`,
      };
    }

    if (
      contentType &&
      !contentType.includes('text/html') &&
      !contentType.includes('text/plain') &&
      !contentType.includes('application/xhtml')
    ) {
      return {
        ok: false,
        errorCode: 'EXTRACTION_FAILED',
        errorMessage: `Unsupported website content type (${contentType}).`,
      };
    }

    return {
      ok: true,
      finalUrl: check.normalizedUrl,
      origin: check.origin,
      pinnedIp: check.pinnedIp,
      html: rawBody.slice(0, MAX_HTML_BYTES),
    };
  }

  return { ok: false, errorCode: 'WEBSITE_INACCESSIBLE', errorMessage: 'Too many redirects while accessing website.' };
}

/**
 * Retrieves accessible public website content safely (SSRF-guarded, IP-pinned, size-bounded).
 * @param {string} rawUrl
 * @param {{ fetchImpl?: typeof fetch, requestImpl?: any, dnsLookup?: any, timeoutMs?: number }} [options]
 */
export async function extractWebsiteEvidence(rawUrl, options = {}) {
  const timeoutMs = typeof options.timeoutMs === 'number' && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_TIMEOUT_MS;

  const primary = await fetchWithSafeRedirects(rawUrl, {
    fetchImpl: options.fetchImpl,
    requestImpl: options.requestImpl,
    dnsLookup: options.dnsLookup,
    timeoutMs,
  });
  if (!primary.ok) return primary;

  const pages = [];
  const primaryExtracted = extractReadableTextFromHtml(primary.html);
  pages.push({
    page_url: primary.finalUrl,
    title: primaryExtracted.title,
    meta_description: primaryExtracted.metaDescription,
    extracted_text: primaryExtracted.text,
  });

  // Optionally fetch one same-origin /about page if found in links (strictly <= MAX_PAGES)
  if (pages.length < MAX_PAGES) {
    const aboutMatch = primary.html.match(/href=["'](\/about[^"'#?]*|https?:\/\/[^"']*\/about[^"'#?]*)["']/i);
    if (aboutMatch?.[1]) {
      try {
        const candidateUrl = new URL(aboutMatch[1], primary.origin).toString();
        if (new URL(candidateUrl).origin === primary.origin && candidateUrl !== primary.finalUrl) {
          const aboutRes = await fetchWithSafeRedirects(candidateUrl, {
            fetchImpl: options.fetchImpl,
            requestImpl: options.requestImpl,
            dnsLookup: options.dnsLookup,
            timeoutMs,
          });
          if (aboutRes.ok) {
            const aboutExt = extractReadableTextFromHtml(aboutRes.html);
            if (aboutExt.text.length >= MIN_USEFUL_CHARS) {
              pages.push({
                page_url: aboutRes.finalUrl,
                title: aboutExt.title,
                meta_description: aboutExt.metaDescription,
                extracted_text: aboutExt.text.slice(0, Math.floor(MAX_TEXT_CHARS / 2)),
              });
            }
          }
        }
      } catch {
        // Ignore secondary page errors
      }
    }
  }

  const totalChars = pages.reduce(
    (sum, p) => sum + p.extracted_text.length + p.title.length + p.meta_description.length,
    0
  );
  if (totalChars < MIN_USEFUL_CHARS) {
    return {
      ok: false,
      errorCode: 'INSUFFICIENT_CONTENT',
      errorMessage: 'Retrieved website does not contain enough readable text to extract a company profile.',
    };
  }

  return {
    ok: true,
    canonicalUrl: primary.finalUrl,
    pages,
  };
}
