# Security Policy

## Reporting a vulnerability
If you find a security issue in `bati`, please **do not** open a public issue containing exploit details or real tokens. Use GitHub's **Security → Advisories → Report a vulnerability** tab on the repository (private vulnerability reporting).

If you accidentally exposed a Discord token:
1. Change your Discord password immediately (this invalidates all user tokens for the account).
2. Log out of sessions you do not recognize.
3. Never commit real tokens to git issues, PRs, or screenshots.

## Threat Model & Architecture
`bati` is a local-only, single-file Node.js CLI/TUI tool. Its threat model and defenses:

- **No network listener**: opens no ports, starts no HTTP server, exposes no web UI (no CSRF, XSS, or unauthenticated local API surface).
- **Zero third-party dependencies**: uses only Node built-ins (`fs`, `path`, `os`, `crypto`, `readline`) and native `fetch`. No `node_modules` supply-chain risk.
- **Fixed API origin + strict routing**: requests can only go to `https://discord.com/api/v10/...`. `validEndpoint()` enforces a strict allowlist regex and rejects `..`, leading `//`, `%2e`, and backslashes. `fetch` uses `redirect: 'error'`, so the `Authorization` header can never follow a redirect to another host.
- **Method allowlist**: only `GET` and `DELETE` are permitted (`POST`/`PUT`/`PATCH` throw before `fetch` runs). It cannot send, edit, or react to messages.
- **Encryption at rest**: tokens are stored in `vault.bin` using AES-256-GCM (authenticated encryption) with keys derived via `scrypt` (`N=16384, r=8, p=1`, 16-byte random salt, 12-byte random IV per write). Authenticated tag verification rejects wrong passwords and tampered ciphertext.
- **Atomic vault writes**: writes to a random temporary file, calls `fsync`, sets `0o600` permissions where supported, then atomically renames over `vault.bin` (never leaves a half-written vault). Directory permissions `0o700` where supported.
- **Memory hygiene**: derived keys and decrypted plaintext buffers are zeroed (`Buffer.fill(0)`) after use; on `[0]` Lock & Exit, in-memory account arrays and password references are cleared before `process.exit`.
- **Input masking without `readline` echo**: `ask()` uses raw-mode `keypress` events directly instead of overriding `readline._writeToOutput` (which is ignored in modern Node versions because `readline` uses internal symbols). Typed secrets are never echoed to stdout.
- **Terminal injection defense**: all strings originating from Discord (usernames, guild names, channel names, message previews, error messages) pass through `stripControl()` / `safeText()`, removing ANSI CSI/OSC sequences, C0/C1 control bytes, and Unicode bidi override characters.
- **Token leakage prevention**: tokens are masked on input, redacted from error strings (`redactSecrets`), and intentionally excluded from `accounts-report-safe.json`.
- **No process execution**: never invokes `child_process`, shell commands, or external binaries.
- **No token scraping**: never reads Discord Desktop `leveldb`, browser storage, cookies, or other applications' files. Tokens are entered manually by the user.
- **Scope containment**: message deletion matches strictly `m.author.id === meId` (verified from `/users/@me`), paginates own-message history only, requires Dry-Run preview + exact `DELETE <count>` confirmation before deleting, and stops immediately on CAPTCHA (no bypass) or persistent rate limits.

## Limitations (out of scope)
- Master password recovery is impossible by design (there is no backdoor or cloud copy).
- `bati` cannot protect against malware/keyloggers already running on your machine, someone watching your screen, or memory dumps of a live process.
- Using user tokens in scripts violates Discord's Terms of Service and may result in account suspension/ban or CAPTCHA challenges. `bati` never bypasses CAPTCHAs.
