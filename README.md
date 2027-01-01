# bati

Multi-account Discord message cleaner for your own messages. Runs locally in the terminal with zero npm dependencies.

```text
                    ,-.-,
                   ( ( ) )
                    '.-'
                   \  |  /   <3
                    \ | /
                .'''''|''''''.  <3
              /               \
             |                 |---.
            | ~ •       • ~         \
            |       ‿              /
         .--|                    _/
          \__/                  |
             |                 |
              |               |
               '_____________'
  ██████╗  █████╗ ████████╗██╗
  ██╔══██╗██╔══██╗╚══██╔══╝██║
  ██████╔╝███████║   ██║   ██║
  ██╔══██╗██╔══██║   ██║   ██║
  ██████╔╝██║  ██║   ██║   ██║
  ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚═╝
```

Tokens are stored in an encrypted local vault (`vault.bin`) protected by a master password. Tokens are typed/pasted manually, never pulled from Discord files or browser storage. It only reads messages (`GET`) and deletes them (`DELETE`), never touches other people's messages, and stops if Discord asks for a CAPTCHA.

> Automating a user account violates Discord's Terms of Service and can get the account banned. Deletion is permanent — request a data export in Discord settings first if you want a backup.

## Requirements & install

Node.js 18.17 or newer (no `npm install` needed).

- Windows: double-click `BATI.cmd`, or run `node bati.js`.
- Linux / macOS: `node bati.js` or `./start.sh`.

Optional global command:

```bash
npm install -g .
bati
```

On Windows PowerShell, if `npm.ps1` is blocked by ExecutionPolicy, run `npm.cmd` instead of `npm`, or use `node bati.js` directly.

## Master password & vault files

On first launch you set a master password (at least 8 characters, shown as `*` while typing). It encrypts the vault and cannot be recovered if forgotten. You get 3 attempts when unlocking; `Ctrl+C` quits and `Ctrl+U` clears the input line.

Files are kept in:
- Windows: `%LOCALAPPDATA%\bati-dolphin-cleaner\`
- Linux / macOS: `~/.local/share/bati-dolphin-cleaner/`

`vault.bin` holds encrypted tokens. `accounts-report-safe.json` is written by the dashboard and contains account info only, never tokens. If you forget the password, close `bati`, delete `vault.bin`, and start again — this only wipes locally saved tokens and does not revoke them on Discord. To revoke a token on Discord, change that account's password.

## Getting your token

1. Open Discord in a browser and press `F12` -> **Network**.
2. Refresh the page, click a request to `api` (like `users/@me`), and open **Headers**.
3. Copy the value of the `Authorization` header (without the word `Authorization`).

## Menu

| Option | What it does |
|---|---|
| `[1]` Dashboard | Checks each token live and shows username, ID, creation date, server/DM counts, MFA status, etc. Updates changed usernames in the vault. |
| `[2]` Add account | Verifies a token with Discord before saving. If that account ID is already saved, it updates its token instead of duplicating. |
| `[3]` Remove account | Removes an account from the local vault only (type `YES` to confirm). |
| `[4]` Dry-Run scan | Runs the full search and shows match counts plus samples without deleting anything. |
| `[5]` Delete messages | Same scan first, then asks for exact confirmation before deleting. |
| `[6]` Change password | Re-encrypts the vault with a new master password. |
| `[0]` Exit | Locks and exits. |

### How scanning and deletion work

`[4]` and `[5]` ask the same questions:

1. **Accounts:** Enter or `all` for all, or numbers/ranges like `1,3` or `2-4`.
2. **Scope:**
   - `[1]` Direct messages currently in your DM list (closed DMs not listed won't be scanned).
   - `[2]` One server by ID.
   - `[3]` Everything (all servers + DMs — asks you to type `ALL`).
   - `[4]` One specific channel or DM ID.
3. **Age filter:** All dates, older than 7/30/90 days, or a custom number of days (`14` means messages older than 14 days).
4. **Max pages:** `100` messages per page. `0` (default) scans full history; `2` only scans the latest 200 messages per channel.
5. **Delay (`[5]`):** Time between deletions in ms, minimum `800`, default `1300`. Higher is safer.

Every selected token is checked first. Only messages with `author.id` matching your verified user ID are selected. Each account prints a summary and a few previews before continuing.

For `[5]`, you must type `DELETE <count>` exactly as shown (e.g. `DELETE 142`), otherwise nothing happens. Only one account is processed at a time.

Stopping:
- `q` or `Ctrl+C` during live deletion finishes the current request and stops cleanly with a summary.
- If scanning hits a CAPTCHA or persistent rate limit, deletion will not start at all.

### Rate limits and stops

- **HTTP 429:** waits for `retry_after` and retries up to 6 times; if still rate-limited, stops the whole run.
- **CAPTCHA:** stops immediately (during dashboard, scan, or deletion). Never bypassed.
- **HTTP 401:** skips that account and moves to the next.
- **5 consecutive errors** during deletion: aborts everything to avoid anti-spam flags.

Tip: try Dry-Run on one channel first, and keep delays around 1300–2000 ms on larger runs.

## Tests

Runs offline checks on encryption, sanitization, endpoint guards, and masking:

```bash
node bati.js --self-test
```

## Common issues

- **`Wrong password or corrupted vault`:** check Caps Lock and keyboard language (use English layout).
- **`TOKEN INVALID / EXPIRED` in dashboard:** Discord password was changed or session ended. Re-add a fresh token via `[2]`.
- **Messages missing from a DM:** open the DM in Discord first, or use scope `[4]` with the channel ID.
- **`STOP: CAPTCHA triggered` / `Persistent HTTP 429`:** Discord limited the account. Use Discord normally for a while, then retry with a smaller scope and longer delay.

## License

MIT
