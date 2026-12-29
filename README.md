# Hacker Card CLI

A tiny, zero-dependency Node.js command-line tool that prints a styled terminal **Hacker Card** for [`@sethacked`](https://sethacked.com). Built for the setHacked Tutorial Jam.

```
╭────────────────────────────────────────────────────────────────────────────╮
│                __  __            _              ____              _        │
│  ___  ___  ___| |_| |  __ _  ___| | _____  __ _|  _ \ __ _ _ __ __| |      │
│ / __|/ _ \/ __| __| | / _` |/ __| |/ / _ \/ _` | |_) / _` | '__/ _` |      │
│ \__ \  __/\__ \ |_| || (_| | (__|   <  __/ (_| |  __/ (_| | | | (_| |      │
│ |___/\___||___/\__|_| \__,_|\___|_|\_\___|\__,_|_|   \__,_|_|  \__,_|      │
│                      H A C K E R   C A R D                                 │
│                                                                            │
│ @sethacked  setHacked                                                      │
│ builder & founder shipping hackathon infrastructure and AI-assisted        │
│ developer tools at setHacked                                               │
├────────────────────────────────────────────────────────────────────────────┤
│ Stack      TypeScript · Node.js · AWS CDK · DynamoDB · CloudFront · MCP    │
│ Favorite   $ curl -s https://sethacked.com/api/health                      │
│ Site       https://sethacked.com                                           │
│ Docs       https://sethacked.com/docs                                      │
│ Repo       https://github.com/jasondotsetHacked/tiny-CLI-Hacker-Card       │
╰────────────────────────────────────────────────────────────────────────────╯
```

The card includes a fun ASCII banner, the `@sethacked` handle, a short bio, the current stack, a favorite command, and public links. `--live` adds a **Live setHacked Platform Status** block from the unauthenticated public API documented at [https://sethacked.com/docs](https://sethacked.com/docs).

## Requirements

- Node.js 18 or newer
- No npm install step and no third-party packages

## Installation

Clone the public repository and run the CLI with Node:

```bash
git clone https://github.com/jasondotsetHacked/tiny-CLI-Hacker-Card.git
cd tiny-CLI-Hacker-Card
node bin/hacker-card.js
```

Optional global link (still zero runtime dependencies):

```bash
npm link
hacker-card --help
```

## Usage

```bash
node bin/hacker-card.js
node bin/hacker-card.js --compact
node bin/hacker-card.js --json
node bin/hacker-card.js --live
node bin/hacker-card.js --live --json
node bin/hacker-card.js --no-color
node bin/hacker-card.js --help
```

| Flag | Description |
| --- | --- |
| `--compact` | Condensed single-screen summary card |
| `--json` | Machine-readable JSON on stdout |
| `--live` | Fetch live public setHacked platform status |
| `--no-color` | Disable ANSI colors |
| `-h`, `--help` | Show usage |
| `-v`, `--version` | Show the CLI version |

Unknown flags print a usage error and exit with a non-zero status.

Colors also turn off when the `NO_COLOR` environment variable is set:

```bash
NO_COLOR=1 node bin/hacker-card.js
```

## Live setHacked API

`--live` queries only the public, unauthenticated endpoints listed at [https://sethacked.com/docs](https://sethacked.com/docs):

- `GET https://sethacked.com/api/health` → `{ "status": "ok" }`
- `GET https://sethacked.com/api/hello` → `{ "message": "..." }`
- `GET https://sethacked.com/api/config` → invite gating, public access, signup pause, read-only mode, optional global banner
- `GET https://sethacked.com/api/site-config` → `signupsOpen`, broadcast banner, featured hackathon id

Each request uses a 3-second timeout. If the platform is offline or returns a non-200 response, the CLI still prints the local card and shows a graceful fallback instead of crashing. Combine `--live --json` to include a `platform` object in the JSON payload.

These routes do not use API keys, tokens, or sign-in.

## Security

- Zero third-party npm dependencies, which keeps the supply chain small.
- No hardcoded secrets, tokens, internal URLs, or personal data.
- `--live` talks only to the fixed HTTPS origin `https://sethacked.com`.
- Remote JSON is size-bounded before parsing.
- Strings returned by the API are stripped of ANSI and other terminal control characters before they are printed, which blocks terminal escape injection.
- Redirects are rejected, credentials are omitted, and the CLI never sends `Authorization` headers.

## Tests

```bash
npm test
```

The suite uses Node's built-in test runner (`node --test`) and covers card rendering, `--compact`, `--json`, `--no-color` / `NO_COLOR`, `--help`, unknown flags, ANSI sanitization of untrusted remote strings, and mocked `--live` success plus offline fallback.

## License

MIT. See [LICENSE](LICENSE).
