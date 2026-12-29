import { Writable } from 'node:stream';

export function createCapture() {
  let text = '';
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      text += chunk.toString();
      callback();
    },
  });
  return {
    stream,
    read() {
      return text;
    },
  };
}

export function jsonResponse(body, status = 200) {
  const raw = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    status,
    body: null,
    async text() {
      return raw;
    },
  };
}

export function mockPlatformFetch(overrides = {}) {
  const payloads = {
    '/api/health': { status: 'ok' },
    '/api/hello': { message: 'hello from setHacked' },
    '/api/config': {
      inviteRequired: true,
      publicAccess: false,
      signupsPaused: false,
      readOnlyMode: false,
      globalBanner: { enabled: false, message: '', tone: 'info' },
    },
    '/api/site-config': {
      signupsOpen: true,
      broadcastBanner: { enabled: false, message: '', tone: 'info' },
      featuredHackathonId: null,
    },
    ...overrides,
  };

  return async (url) => {
    const parsed = new URL(url);
    if (parsed.origin !== 'https://sethacked.com') {
      throw new Error(`Unexpected origin ${parsed.origin}`);
    }
    const payload = payloads[parsed.pathname];
    if (payload instanceof Error) throw payload;
    if (payload && typeof payload === 'object' && 'statusCode' in payload) {
      return jsonResponse(payload.body ?? {}, payload.statusCode);
    }
    if (payload === undefined) {
      return jsonResponse({ error: 'missing' }, 404);
    }
    return jsonResponse(payload);
  };
}
