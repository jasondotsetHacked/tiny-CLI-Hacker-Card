import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createTheme, hasAnsi, shouldUseColor } from '../src/color.js';
import { renderCard, renderJson } from '../src/render.js';
import { run } from '../src/cli.js';
import { createCapture } from './helpers.js';

describe('card rendering', () => {
  it('renders the full styled card with banner, bio, stack, and links', () => {
    const card = renderCard({ theme: createTheme(true) });
    assert.match(card, /H A C K E R   C A R D/);
    assert.match(card, /@sethacked/);
    assert.match(card, /builder & founder shipping hackathon infrastructure/);
    assert.match(card, /TypeScript/);
    assert.match(card, /DynamoDB/);
    assert.match(card, /https:\/\/sethacked.com\/docs/);
    assert.match(card, /tiny-CLI-Hacker-Card/);
    assert.match(card, /╭/);
    assert.equal(hasAnsi(card), true);
  });

  it('renders a condensed --compact card', () => {
    const full = renderCard({ theme: createTheme(false) });
    const compact = renderCard({ compact: true, theme: createTheme(false) });
    assert.match(compact, /setHacked  ·  Hacker Card/);
    assert.match(compact, /@sethacked/);
    assert.equal(compact.includes('H A C K E R   C A R D'), false);
    assert.ok(compact.split('\n').length < full.split('\n').length);
  });

  it('emits valid JSON for --json', async () => {
    const stdout = createCapture();
    const code = await run(['--json'], { stdout: stdout.stream, stderr: createCapture().stream, env: {} });
    assert.equal(code, 0);
    const payload = JSON.parse(stdout.read());
    assert.equal(payload.handle, '@sethacked');
    assert.deepEqual(payload.stack, [
      'TypeScript',
      'Node.js',
      'AWS CDK',
      'DynamoDB',
      'CloudFront',
      'MCP',
    ]);
    assert.equal(payload.platform, undefined);
    assert.equal(hasAnsi(stdout.read()), false);
  });

  it('disables ANSI colors with --no-color and NO_COLOR', async () => {
    assert.equal(shouldUseColor({ noColorFlag: true, env: {} }), false);
    assert.equal(shouldUseColor({ noColorFlag: false, env: { NO_COLOR: '1' } }), false);
    assert.equal(shouldUseColor({ noColorFlag: false, env: {} }), true);

    const noColorOut = createCapture();
    await run(['--no-color'], { stdout: noColorOut.stream, stderr: createCapture().stream, env: {} });
    assert.equal(hasAnsi(noColorOut.read()), false);
    assert.match(noColorOut.read(), /@sethacked/);

    const envOut = createCapture();
    await run([], { stdout: envOut.stream, stderr: createCapture().stream, env: { NO_COLOR: '' } });
    assert.equal(hasAnsi(envOut.read()), false);
  });

  it('includes a platform object in JSON only when live data is provided', () => {
    const payload = JSON.parse(
      renderJson({
        live: true,
        platform: { ok: true, status: 'ok', origin: 'https://sethacked.com' },
      }),
    );
    assert.equal(payload.platform.status, 'ok');
  });
});
