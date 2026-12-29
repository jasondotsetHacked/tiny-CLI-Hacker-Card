import { BANNER_LINES, COMPACT_BANNER, PROFILE } from './profile.js';
import { visibleLength } from './color.js';
import { sanitizeRemoteString } from './sanitize.js';

const CARD_WIDTH = 74;

function padVisible(text, width) {
  const visible = visibleLength(text);
  if (visible >= width) return text;
  return `${text}${' '.repeat(width - visible)}`;
}

function wrapPlain(text, width) {
  const words = String(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
      continue;
    }
    if (`${current} ${word}`.length <= width) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function boxLine(theme, content, innerWidth) {
  const padded = padVisible(content, innerWidth);
  return `${theme.cyan('│')} ${padded} ${theme.cyan('│')}`;
}

function divider(theme, innerWidth, label) {
  if (!label) {
    return theme.cyan(`├${'─'.repeat(innerWidth + 2)}┤`);
  }
  const title = ` ${label} `;
  const remaining = innerWidth + 2 - title.length;
  const left = Math.max(1, Math.floor(remaining / 2));
  const right = Math.max(1, remaining - left);
  return theme.cyan(`├${'─'.repeat(left)}`) + theme.yellow(title) + theme.cyan(`${'─'.repeat(right)}┤`);
}

function topBorder(theme, innerWidth) {
  return theme.cyan(`╭${'─'.repeat(innerWidth + 2)}╮`);
}

function bottomBorder(theme, innerWidth) {
  return theme.cyan(`╰${'─'.repeat(innerWidth + 2)}╯`);
}

function field(theme, label, value) {
  return `${theme.dim(label.padEnd(10))} ${value}`;
}

function yn(theme, value) {
  return value ? theme.green('yes') : theme.yellow('no');
}

function renderPlatformLines(theme, platform, innerWidth) {
  const lines = [];
  if (!platform) return lines;

  if (platform.status === 'offline') {
    lines.push(theme.red('Platform unreachable — showing the local card only.'));
    if (platform.error) {
      lines.push(theme.dim(sanitizeRemoteString(platform.error, innerWidth)));
    }
    return lines;
  }

  const health = platform.health?.status || 'unknown';
  const hello = platform.hello?.message || 'unavailable';
  lines.push(field(theme, 'Health', health === 'ok' ? theme.green(health) : theme.yellow(health)));
  lines.push(field(theme, 'Hello', theme.white(hello)));

  if (platform.config) {
    lines.push(field(theme, 'Invite', yn(theme, platform.config.inviteRequired)));
    lines.push(field(theme, 'Public', yn(theme, platform.config.publicAccess)));
    lines.push(field(theme, 'Paused', yn(theme, platform.config.signupsPaused)));
    lines.push(field(theme, 'Read-only', yn(theme, platform.config.readOnlyMode)));
    if (platform.config.globalBanner?.enabled && platform.config.globalBanner.message) {
      lines.push(field(theme, 'Banner', theme.magenta(platform.config.globalBanner.message)));
    }
  } else {
    lines.push(field(theme, 'Config', theme.yellow('unavailable')));
  }

  if (platform.siteConfig) {
    lines.push(field(theme, 'Signups', yn(theme, platform.siteConfig.signupsOpen)));
    const featured = platform.siteConfig.featuredHackathonId || 'none';
    lines.push(field(theme, 'Featured', theme.white(featured)));
    if (platform.siteConfig.broadcastBanner?.enabled && platform.siteConfig.broadcastBanner.message) {
      lines.push(field(theme, 'Broadcast', theme.magenta(platform.siteConfig.broadcastBanner.message)));
    }
  } else {
    lines.push(field(theme, 'Site', theme.yellow('unavailable')));
  }

  if (platform.status === 'degraded' && platform.error) {
    lines.push(theme.yellow(`Partial status: ${sanitizeRemoteString(platform.error, innerWidth - 16)}`));
  }

  return lines;
}

export function renderCard({ compact = false, theme, platform = null } = {}) {
  const innerWidth = CARD_WIDTH;
  const lines = [topBorder(theme, innerWidth)];

  if (compact) {
    lines.push(boxLine(theme, theme.bold(theme.magenta(COMPACT_BANNER)), innerWidth));
    lines.push(boxLine(theme, `${theme.cyan(PROFILE.handle)}  ${theme.dim('·')}  ${PROFILE.name}`, innerWidth));
    for (const bioLine of wrapPlain(PROFILE.bio, innerWidth)) {
      lines.push(boxLine(theme, bioLine, innerWidth));
    }
    lines.push(boxLine(theme, field(theme, 'Stack', PROFILE.stack.join(' · ')), innerWidth));
    lines.push(boxLine(theme, field(theme, 'Favorite', theme.green(`$ ${PROFILE.favoriteCommand}`)), innerWidth));
    lines.push(boxLine(theme, field(theme, 'Docs', PROFILE.links[1]), innerWidth));
  } else {
    for (const bannerLine of BANNER_LINES) {
      lines.push(boxLine(theme, theme.bold(theme.magenta(bannerLine)), innerWidth));
    }
    lines.push(boxLine(theme, '', innerWidth));
    lines.push(boxLine(theme, `${theme.bold(theme.cyan(PROFILE.handle))}  ${theme.dim(PROFILE.name)}`, innerWidth));
    for (const bioLine of wrapPlain(PROFILE.bio, innerWidth)) {
      lines.push(boxLine(theme, bioLine, innerWidth));
    }
    lines.push(divider(theme, innerWidth));
    lines.push(boxLine(theme, field(theme, 'Stack', theme.white(PROFILE.stack.join(' · '))), innerWidth));
    lines.push(boxLine(theme, field(theme, 'Favorite', theme.green(`$ ${PROFILE.favoriteCommand}`)), innerWidth));
    lines.push(boxLine(theme, field(theme, 'Site', PROFILE.links[0]), innerWidth));
    lines.push(boxLine(theme, field(theme, 'Docs', PROFILE.links[1]), innerWidth));
    lines.push(boxLine(theme, field(theme, 'Repo', PROFILE.links[2]), innerWidth));
  }

  if (platform) {
    lines.push(divider(theme, innerWidth, 'Live setHacked Platform Status'));
    for (const statusLine of renderPlatformLines(theme, platform, innerWidth)) {
      for (const wrapped of wrapPlainVisible(statusLine, innerWidth)) {
        lines.push(boxLine(theme, wrapped, innerWidth));
      }
    }
  }

  lines.push(bottomBorder(theme, innerWidth));
  return `${lines.join('\n')}\n`;
}

function wrapPlainVisible(text, width) {
  if (visibleLength(text) <= width) return [text];
  // Remote/status lines are already sanitized; wrap on spaces using visible text.
  return wrapPlain(text.replace(/\u001B\[[0-9;]*m/g, ''), width);
}

export function renderJson({ compact = false, live = false, platform = null } = {}) {
  const payload = {
    handle: PROFILE.handle,
    name: PROFILE.name,
    bio: PROFILE.bio,
    stack: [...PROFILE.stack],
    favoriteCommand: PROFILE.favoriteCommand,
    links: [...PROFILE.links],
    compact,
  };
  if (live) {
    payload.platform = platform;
  }
  return `${JSON.stringify(payload, null, 2)}\n`;
}
