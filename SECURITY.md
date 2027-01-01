# Security Policy

## Reporting a vulnerability

Please do not open a public issue with exploit details or real tokens. Use **Security -> Advisories -> Report a vulnerability** on this repository to report privately.

If a Discord token was exposed, change that account's Discord password right away — this invalidates all existing tokens.

## How `bati` handles your data

- Tokens are only entered manually. The tool never reads Discord's local storage or browser files.
- Tokens are stored in `vault.bin` encrypted with AES-256-GCM (keys derived with `scrypt`). Writes are atomic and restricted to your user account where supported.
- Only `GET` and `DELETE` requests to `https://discord.com/api/v10` are allowed, with redirects disabled and a 30-second timeout. Only messages authored by the token's own verified user ID are deleted.
- Tokens are never printed, logged, or included in `accounts-report-safe.json`. Input is masked and server-returned text is stripped of control characters before display.
- No third-party packages, no servers opened, no external commands executed, and no CAPTCHA bypass.

## Out of scope

- A forgotten master password cannot be recovered.
- The tool cannot protect against malware or keyloggers already on your PC.
- Automating a user token violates Discord's Terms of Service and may result in account bans.
