const FLAG_ALIASES = Object.freeze({
  '-h': 'help',
  '--help': 'help',
  '-v': 'version',
  '--version': 'version',
  '--compact': 'compact',
  '--json': 'json',
  '--live': 'live',
  '--no-color': 'noColor',
});

export function parseArgs(argv) {
  const options = {
    help: false,
    version: false,
    compact: false,
    json: false,
    live: false,
    noColor: false,
  };

  for (const arg of argv) {
    if (arg === '--') {
      throw usageError('Unexpected extra arguments');
    }
    if (!arg.startsWith('-')) {
      throw usageError(`Unknown argument: ${arg}`);
    }
    const key = FLAG_ALIASES[arg];
    if (!key) {
      throw usageError(`Unknown flag: ${arg}`);
    }
    options[key] = true;
  }

  return options;
}

export function usageError(message) {
  const error = new Error(message);
  error.code = 'USAGE';
  return error;
}

export function helpText() {
  return [
    'hacker-card — styled terminal Hacker Card for @sethacked',
    '',
    'Usage:',
    '  hacker-card [flags]',
    '  node bin/hacker-card.js [flags]',
    '',
    'Flags:',
    '  --compact     Print a condensed single-screen card',
    '  --json        Print machine-readable JSON to stdout',
    '  --live        Fetch public setHacked platform status',
    '  --no-color    Disable ANSI colors (also honors NO_COLOR)',
    '  -h, --help    Show this help text',
    '  -v, --version Show the CLI version',
    '',
    'Examples:',
    '  node bin/hacker-card.js',
    '  node bin/hacker-card.js --compact',
    '  node bin/hacker-card.js --json',
    '  node bin/hacker-card.js --live',
    '  node bin/hacker-card.js --live --json',
    '  node bin/hacker-card.js --no-color',
    '',
  ].join('\n');
}
