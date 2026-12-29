import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const bin = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'hacker-card.js');

function runBin(args, env = {}) {
  return spawnSync(process.execPath, [bin, ...args], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
}

describe('hacker-card binary', () => {
  it('prints the default card', () => {
    const result = runBin(['--no-color']);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /@sethacked/);
    assert.match(result.stdout, /H A C K E R   C A R D/);
  });

  it('prints compact, json, help, and rejects unknown flags', () => {
    const compact = runBin(['--compact', '--no-color']);
    assert.equal(compact.status, 0);
    assert.match(compact.stdout, /Hacker Card/);

    const json = runBin(['--json']);
    assert.equal(json.status, 0);
    assert.equal(JSON.parse(json.stdout).handle, '@sethacked');

    const help = runBin(['-h']);
    assert.equal(help.status, 0);
    assert.match(help.stdout, /--compact/);

    const unknown = runBin(['--definitely-unknown']);
    assert.equal(unknown.status, 1);
    assert.match(unknown.stderr, /Unknown flag/);
  });
});
