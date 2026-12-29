import { createRequire } from 'node:module';
import { parseArgs, helpText } from './args.js';
import { createTheme, shouldUseColor } from './color.js';
import { fetchPlatformStatus } from './live.js';
import { renderCard, renderJson } from './render.js';

const require = createRequire(import.meta.url);
const { version } = require('../package.json');

function write(stream, text) {
  stream.write(text);
}

export async function run(argv, io = {}) {
  const stdout = io.stdout ?? process.stdout;
  const stderr = io.stderr ?? process.stderr;
  const env = io.env ?? process.env;
  const fetchImpl = io.fetchImpl ?? globalThis.fetch;

  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    write(stderr, `${error.message}\n\n${helpText()}`);
    return 1;
  }

  if (options.help) {
    write(stdout, helpText());
    return 0;
  }

  if (options.version) {
    write(stdout, `${version}\n`);
    return 0;
  }

  const useColor = shouldUseColor({ noColorFlag: options.noColor, env }) && !options.json;
  const theme = createTheme(useColor);

  let platform = null;
  if (options.live) {
    platform = await fetchPlatformStatus({ fetchImpl });
  }

  if (options.json) {
    write(stdout, renderJson({ compact: options.compact, live: options.live, platform }));
    return 0;
  }

  write(stdout, renderCard({ compact: options.compact, theme, platform }));
  return 0;
}

export { version as VERSION };
