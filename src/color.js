import { stripAnsi } from './sanitize.js';

const CODES = Object.freeze({
  reset: '\u001B[0m',
  bold: '\u001B[1m',
  dim: '\u001B[2m',
  cyan: '\u001B[36m',
  magenta: '\u001B[35m',
  yellow: '\u001B[33m',
  green: '\u001B[32m',
  red: '\u001B[31m',
  blue: '\u001B[34m',
  white: '\u001B[37m',
});

export function shouldUseColor({ noColorFlag = false, env = process.env } = {}) {
  if (noColorFlag) return false;
  if (Object.prototype.hasOwnProperty.call(env, 'NO_COLOR')) return false;
  return true;
}

export function createTheme(enabled) {
  const wrap = (code, text) => (enabled ? `${code}${text}${CODES.reset}` : String(text));
  return {
    enabled,
    reset: enabled ? CODES.reset : '',
    bold: (text) => wrap(CODES.bold, text),
    dim: (text) => wrap(CODES.dim, text),
    cyan: (text) => wrap(CODES.cyan, text),
    magenta: (text) => wrap(CODES.magenta, text),
    yellow: (text) => wrap(CODES.yellow, text),
    green: (text) => wrap(CODES.green, text),
    red: (text) => wrap(CODES.red, text),
    blue: (text) => wrap(CODES.blue, text),
    white: (text) => wrap(CODES.white, text),
  };
}

export function visibleLength(text) {
  return stripAnsi(text).length;
}

export function hasAnsi(text) {
  return /\u001B\[[0-9;]*m/.test(String(text));
}
