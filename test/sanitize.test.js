import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseBoundedJson,
  sanitizeRemoteString,
  stripAnsi,
} from '../src/sanitize.js';
import { normalizeHello, normalizeConfig } from '../src/live.js';

describe('sanitize untrusted remote strings', () => {
  it('strips ANSI color and cursor sequences', () => {
    const dirty = '\u001B[31mowned\u001B[0m\u001B[2Jhello';
    assert.equal(stripAnsi(dirty), 'ownedhello');
    assert.equal(sanitizeRemoteString(dirty), 'ownedhello');
  });

  it('strips OSC sequences and leftover control bytes', () => {
    const dirty = 'safe\u001B]0;pwned\u0007text\u0007\u009B31m';
    const clean = sanitizeRemoteString(dirty);
    assert.equal(clean.includes('\u001B'), false);
    assert.equal(clean.includes('\u0007'), false);
    assert.equal(clean.includes('\u009B'), false);
    assert.match(clean, /safe/);
    assert.match(clean, /text/);
  });

  it('bounds remote string length', () => {
    const clean = sanitizeRemoteString('a'.repeat(500), 40);
    assert.equal(clean.length, 40);
  });

  it('rejects oversized or non-object JSON payloads', () => {
    assert.throws(() => parseBoundedJson('[]'), /object/);
    assert.throws(() => parseBoundedJson(`{"x":"${'a'.repeat(40000)}"}`), /size limit/);
  });

  it('sanitizes hello and banner fields from the public API', () => {
    const hello = normalizeHello({ message: '\u001B[32mhello from setHacked\u001B[0m' });
    assert.equal(hello.message, 'hello from setHacked');

    const config = normalizeConfig({
      inviteRequired: true,
      publicAccess: false,
      signupsPaused: false,
      readOnlyMode: false,
      globalBanner: {
        enabled: true,
        message: '\u001B[31mALERT\u001B[0m',
        tone: 'info',
      },
    });
    assert.equal(config.globalBanner.message, 'ALERT');
  });
});
