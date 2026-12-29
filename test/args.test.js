import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs } from '../src/args.js';
import { run } from '../src/cli.js';
import { createCapture } from './helpers.js';

describe('argument parsing', () => {
  it('parses supported flags and aliases', () => {
    const options = parseArgs(['--compact', '--json', '--live', '--no-color']);
    assert.deepEqual(options, {
      help: false,
      version: false,
      compact: true,
      json: true,
      live: true,
      noColor: true,
    });
    assert.equal(parseArgs(['-h']).help, true);
    assert.equal(parseArgs(['-v']).version, true);
  });

  it('rejects unknown flags', () => {
    assert.throws(() => parseArgs(['--wat']), /Unknown flag: --wat/);
  });
});

describe('CLI help and unknown flags', () => {
  it('prints help for --help and -h', async () => {
    const stdout = createCapture();
    const stderr = createCapture();
    const code = await run(['--help'], { stdout: stdout.stream, stderr: stderr.stream, env: {} });
    assert.equal(code, 0);
    assert.match(stdout.read(), /Usage:/);
    assert.match(stdout.read(), /--live/);
    assert.equal(stderr.read(), '');
  });

  it('prints the version for --version', async () => {
    const stdout = createCapture();
    const code = await run(['--version'], { stdout: stdout.stream, stderr: createCapture().stream, env: {} });
    assert.equal(code, 0);
    assert.equal(stdout.read().trim(), '1.0.0');
  });

  it('exits non-zero for unknown flags and prints usage', async () => {
    const stdout = createCapture();
    const stderr = createCapture();
    const code = await run(['--nope'], { stdout: stdout.stream, stderr: stderr.stream, env: {} });
    assert.equal(code, 1);
    assert.equal(stdout.read(), '');
    assert.match(stderr.read(), /Unknown flag: --nope/);
    assert.match(stderr.read(), /Usage:/);
  });
});
