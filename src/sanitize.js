const ANSI_PATTERN =
  // CSI, OSC, DCS, and other ESC-prefixed sequences, plus leftover ESC bytes.
  /\u001B(?:\[[0-9;?]*[ -/]*[@-~]|\][^\u0007\u001B]*(?:\u0007|\u001B\\)|[PX^_][^\u001B]*\u001B\\|[@-Z\\-_])/g;

const CONTROL_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

export const DEFAULT_MAX_STRING = 280;
export const DEFAULT_MAX_JSON_BYTES = 32 * 1024;

export function stripAnsi(value) {
  return String(value).replace(ANSI_PATTERN, '').replace(/\u001B/g, '');
}

export function sanitizeRemoteString(value, maxLen = DEFAULT_MAX_STRING) {
  if (value == null) return '';
  let text = stripAnsi(String(value));
  text = text.replace(CONTROL_PATTERN, '');
  text = text.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length > maxLen) {
    text = text.slice(0, maxLen);
  }
  return text;
}

export function parseBoundedJson(raw, maxBytes = DEFAULT_MAX_JSON_BYTES) {
  if (typeof raw !== 'string') {
    throw new Error('Expected a JSON string');
  }
  if (Buffer.byteLength(raw, 'utf8') > maxBytes) {
    throw new Error('JSON payload exceeds size limit');
  }
  const parsed = JSON.parse(raw);
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('JSON payload must be an object');
  }
  return parsed;
}

export function asBoolean(value) {
  return value === true;
}

export function asNullableString(value, maxLen = DEFAULT_MAX_STRING) {
  if (value == null) return null;
  const text = sanitizeRemoteString(value, maxLen);
  return text.length > 0 ? text : null;
}
