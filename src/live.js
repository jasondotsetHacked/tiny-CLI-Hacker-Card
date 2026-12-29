import {
  asBoolean,
  asNullableString,
  parseBoundedJson,
  sanitizeRemoteString,
} from './sanitize.js';

export const LIVE_ORIGIN = 'https://sethacked.com';
export const LIVE_TIMEOUT_MS = 3000;
export const LIVE_PATHS = Object.freeze({
  health: '/api/health',
  hello: '/api/hello',
  config: '/api/config',
  siteConfig: '/api/site-config',
});

export function assertSafeLiveUrl(urlString) {
  const url = new URL(urlString);
  if (url.protocol !== 'https:') {
    throw new Error('Live requests must use HTTPS');
  }
  if (url.origin !== LIVE_ORIGIN) {
    throw new Error('Live requests must stay on https://sethacked.com');
  }
  if (url.username || url.password) {
    throw new Error('Live requests must not include credentials');
  }
  return url;
}

export function liveUrl(path) {
  return assertSafeLiveUrl(new URL(path, LIVE_ORIGIN).href).href;
}

async function readBoundedBody(response, maxBytes) {
  const reader = response.body?.getReader?.();
  if (!reader) {
    const text = await response.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw new Error('Response exceeds size limit');
    }
    return text;
  }

  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      try {
        await reader.cancel();
      } catch {
        // Ignore cancel errors; the size limit already failed the request.
      }
      throw new Error('Response exceeds size limit');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))).toString('utf8');
}

export async function fetchJson(path, { fetchImpl = globalThis.fetch, timeoutMs = LIVE_TIMEOUT_MS } = {}) {
  const url = liveUrl(path);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      redirect: 'error',
      credentials: 'omit',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response || response.status !== 200) {
      throw new Error(`Unexpected status ${response?.status ?? 'unknown'}`);
    }
    const raw = await readBoundedBody(response, 32 * 1024);
    return parseBoundedJson(raw);
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeBanner(banner) {
  if (!banner || typeof banner !== 'object' || Array.isArray(banner)) {
    return { enabled: false, message: '', tone: '' };
  }
  return {
    enabled: asBoolean(banner.enabled),
    message: sanitizeRemoteString(banner.message ?? ''),
    tone: sanitizeRemoteString(banner.tone ?? '', 32),
  };
}

export function normalizeHealth(payload) {
  return { status: sanitizeRemoteString(payload?.status ?? '', 32) };
}

export function normalizeHello(payload) {
  return { message: sanitizeRemoteString(payload?.message ?? '') };
}

export function normalizeConfig(payload) {
  return {
    inviteRequired: asBoolean(payload?.inviteRequired),
    publicAccess: asBoolean(payload?.publicAccess),
    signupsPaused: asBoolean(payload?.signupsPaused),
    readOnlyMode: asBoolean(payload?.readOnlyMode),
    globalBanner: sanitizeBanner(payload?.globalBanner),
  };
}

export function normalizeSiteConfig(payload) {
  return {
    signupsOpen: asBoolean(payload?.signupsOpen),
    broadcastBanner: sanitizeBanner(payload?.broadcastBanner),
    featuredHackathonId: asNullableString(payload?.featuredHackathonId, 80),
  };
}

function offlinePlatform(reason) {
  return {
    ok: false,
    origin: LIVE_ORIGIN,
    status: 'offline',
    error: sanitizeRemoteString(reason || 'platform unreachable', 120),
    health: null,
    hello: null,
    config: null,
    siteConfig: null,
  };
}

export async function fetchPlatformStatus(options = {}) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? LIVE_TIMEOUT_MS;

  const jobs = [
    ['health', LIVE_PATHS.health, normalizeHealth],
    ['hello', LIVE_PATHS.hello, normalizeHello],
    ['config', LIVE_PATHS.config, normalizeConfig],
    ['siteConfig', LIVE_PATHS.siteConfig, normalizeSiteConfig],
  ];

  const results = await Promise.all(
    jobs.map(async ([key, path, normalize]) => {
      try {
        const payload = await fetchJson(path, { fetchImpl, timeoutMs });
        return [key, normalize(payload), null];
      } catch (error) {
        const reason = error?.name === 'AbortError' ? 'request timed out' : error?.message || 'request failed';
        return [key, null, reason];
      }
    }),
  );

  const platform = {
    ok: true,
    origin: LIVE_ORIGIN,
    status: 'ok',
    error: null,
    health: null,
    hello: null,
    config: null,
    siteConfig: null,
  };

  const failures = [];
  for (const [key, value, error] of results) {
    platform[key] = value;
    if (error) failures.push(`${key}: ${error}`);
  }

  if (failures.length === jobs.length) {
    return offlinePlatform(failures[0] || 'platform unreachable');
  }

  if (failures.length > 0) {
    platform.ok = false;
    platform.status = 'degraded';
    platform.error = sanitizeRemoteString(failures.join('; '), 200);
  }

  return platform;
}
