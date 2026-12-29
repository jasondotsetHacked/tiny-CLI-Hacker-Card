import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fetchPlatformStatus, liveUrl, LIVE_ORIGIN } from '../src/live.js';
import { run } from '../src/cli.js';
import { createCapture, mockPlatformFetch } from './helpers.js';
import { hasAnsi } from '../src/color.js';

describe('live public API integration', () => {
  it('only builds HTTPS URLs on the fixed setHacked origin', () => {
    assert.equal(liveUrl('/api/health'), 'https://sethacked.com/api/health');
    assert.equal(LIVE_ORIGIN, 'https://sethacked.com');
    assert.throws(() => liveUrl('https://evil.example/api/health'), /https:\/\/sethacked.com/);
  });

  it('loads mocked live platform status', async () => {
    const platform = await fetchPlatformStatus({ fetchImpl: mockPlatformFetch() });
    assert.equal(platform.ok, true);
    assert.equal(platform.status, 'ok');
    assert.equal(platform.health.status, 'ok');
    assert.equal(platform.hello.message, 'hello from setHacked');
    assert.equal(platform.config.inviteRequired, true);
    assert.equal(platform.siteConfig.signupsOpen, true);
  });

  it('falls back when the platform is offline', async () => {
    const platform = await fetchPlatformStatus({
      fetchImpl: async () => {
        throw new Error('network down');
      },
    });
    assert.equal(platform.ok, false);
    assert.equal(platform.status, 'offline');
    assert.match(platform.error, /network down/);
  });

  it('falls back on non-200 responses', async () => {
    const platform = await fetchPlatformStatus({
      fetchImpl: mockPlatformFetch({
        '/api/health': { statusCode: 503, body: { status: 'down' } },
        '/api/hello': { statusCode: 503, body: {} },
        '/api/config': { statusCode: 503, body: {} },
        '/api/site-config': { statusCode: 503, body: {} },
      }),
    });
    assert.equal(platform.status, 'offline');
  });

  it('renders a live status block on the card', async () => {
    const stdout = createCapture();
    const code = await run(['--live', '--no-color'], {
      stdout: stdout.stream,
      stderr: createCapture().stream,
      env: {},
      fetchImpl: mockPlatformFetch(),
    });
    assert.equal(code, 0);
    const output = stdout.read();
    assert.match(output, /Live setHacked Platform Status/);
    assert.match(output, /hello from setHacked/);
    assert.match(output, /Health/);
  });

  it('includes sanitized platform data for --live --json', async () => {
    const stdout = createCapture();
    const code = await run(['--live', '--json'], {
      stdout: stdout.stream,
      stderr: createCapture().stream,
      env: {},
      fetchImpl: mockPlatformFetch({
        '/api/hello': { message: '\u001B[31mhello from setHacked\u001B[0m' },
      }),
    });
    assert.equal(code, 0);
    const raw = stdout.read();
    const payload = JSON.parse(raw);
    assert.equal(payload.platform.hello.message, 'hello from setHacked');
    assert.equal(raw.includes('\u001B'), false);
  });

  it('still prints the card when live lookup fails', async () => {
    const stdout = createCapture();
    const code = await run(['--live'], {
      stdout: stdout.stream,
      stderr: createCapture().stream,
      env: {},
      fetchImpl: async () => {
        throw new Error('offline');
      },
    });
    assert.equal(code, 0);
    assert.match(stdout.read(), /@sethacked/);
    assert.match(stdout.read(), /Platform unreachable/);
  });

  it('does not print injected ANSI from remote strings on the live card', async () => {
    const stdout = createCapture();
    await run(['--live', '--no-color'], {
      stdout: stdout.stream,
      stderr: createCapture().stream,
      env: {},
      fetchImpl: mockPlatformFetch({
        '/api/hello': { message: 'hello\u001B[31mINJECT\u001B[0m' },
      }),
    });
    const output = stdout.read();
    assert.equal(hasAnsi(output), false);
    assert.equal(output.includes('\u001B'), false);
    assert.match(output, /helloINJECT/);
  });
});
