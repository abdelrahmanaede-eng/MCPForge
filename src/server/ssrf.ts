import dns from 'node:dns/promises';
import net from 'node:net';

const MAX_FETCH_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_REDIRECTS = 3;
const FETCH_TIMEOUT_MS = 12_000;

function isPrivateOrReservedIPv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // loopback
  if (a === 169 && b === 254) return true; // link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // private 172.16/12
  if (a === 192 && b === 0 && c === 0) return true;
  if (a === 192 && b === 0 && c === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // private 192.168/16
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateOrReservedIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::' || normalized === '::1') return true;
  // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1
  if (normalized.startsWith('::ffff:')) {
    const tail = normalized.slice(7);
    if (net.isIPv4(tail)) return isPrivateOrReservedIPv4(tail);
    // Hex form e.g. ::ffff:7f00:1
    const hexMatch = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const v4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      return isPrivateOrReservedIPv4(v4);
    }
    return true;
  }
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA fc00::/7
  if (/^fe[89ab]/.test(normalized)) return true; // link-local fe80::/10
  if (normalized.startsWith('ff')) return true; // multicast
  return false;
}

export function isBlockedIpAddress(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateOrReservedIPv4(ip);
  if (version === 6) return isPrivateOrReservedIPv6(ip);
  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/\.$/, '');
  if (!h) return true;
  if (h === 'localhost' || h.endsWith('.localhost')) return true;
  if (h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.arpa')) return true;
  if (h === 'metadata.google.internal' || h === 'metadata') return true;

  // Catch numeric / hex / octal IP representations (e.g., 2130706433, 0x7f000001, 0177.0.0.1)
  if (/^\d+$/.test(h) || /^0x[0-9a-f]+$/i.test(h)) return true;
  if (/^0\d+\./.test(h)) return true;
  return false;
}

export async function assertSafeRemoteUrl(
  rawUrl: string,
  lookupFn: (hostname: string) => Promise<Array<{ address: string }>> = (host) =>
    dns.lookup(host, { all: true, verbatim: true })
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid URL format.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only HTTP and HTTPS specification URLs are allowed.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs containing embedded credentials are not allowed.');
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  if (isBlockedHostname(host)) {
    throw new Error('Access to local, internal, or reserved hostnames is blocked.');
  }

  if (net.isIP(host)) {
    if (isBlockedIpAddress(host)) {
      throw new Error('Access to private, loopback, or link-local IP addresses is blocked.');
    }
    return parsed;
  }

  let records: Array<{ address: string }>;
  try {
    records = await lookupFn(host);
  } catch {
    throw new Error(`Could not resolve hostname "${host}".`);
  }

  if (!records || records.length === 0) {
    throw new Error(`Hostname "${host}" returned no DNS records.`);
  }

  for (const record of records) {
    if (isBlockedIpAddress(record.address)) {
      throw new Error(
        'Specification URL resolves to a private, loopback, or reserved IP address and was blocked.'
      );
    }
  }

  return parsed;
}

export async function fetchOpenApiSpecSafely(
  rawUrl: string
): Promise<{ text: string; finalUrl: string; contentType: string }> {
  let currentUrl = rawUrl;
  let hops = 0;

  while (hops <= MAX_REDIRECTS) {
    const safeUrl = await assertSafeRemoteUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(safeUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          Accept: 'application/json, application/yaml, text/yaml, text/plain, */*',
          'User-Agent': 'MCPForge-SpecImporter/1.0',
        },
      });
    } catch (err) {
      clearTimeout(timer);
      if ((err as Error).name === 'AbortError') {
        throw new Error('Timed out while fetching OpenAPI specification URL.');
      }
      throw new Error(`Failed to fetch specification URL: ${(err as Error).message}`);
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error('Upstream server returned a redirect without a Location header.');
      }
      if (hops >= MAX_REDIRECTS) {
        throw new Error('Too many redirects while fetching specification URL.');
      }
      currentUrl = new URL(location, safeUrl).toString();
      hops++;
      continue;
    }

    if (!response.ok) {
      throw new Error(`Specification URL returned HTTP ${response.status} ${response.statusText}.`);
    }

    const contentLength = Number(response.headers.get('content-length') || '0');
    if (contentLength > MAX_FETCH_BYTES) {
      throw new Error('Remote specification exceeds the 5 MB size limit.');
    }

    const reader = response.body?.getReader();
    if (!reader) {
      const text = await response.text();
      if (Buffer.byteLength(text, 'utf8') > MAX_FETCH_BYTES) {
        throw new Error('Remote specification exceeds the 5 MB size limit.');
      }
      return {
        text,
        finalUrl: safeUrl.toString(),
        contentType: response.headers.get('content-type') || 'text/plain',
      };
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_FETCH_BYTES) {
        await reader.cancel();
        throw new Error('Remote specification exceeds the 5 MB size limit.');
      }
      chunks.push(value);
    }

    const merged = Buffer.concat(chunks.map((c) => Buffer.from(c)));
    return {
      text: merged.toString('utf8'),
      finalUrl: safeUrl.toString(),
      contentType: response.headers.get('content-type') || 'text/plain',
    };
  }

  throw new Error('Exceeded maximum redirect limit.');
}
