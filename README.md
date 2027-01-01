# bati — Dolphin & Rose Multi-Account Message Cleaner

`bati` is a local, zero-dependency Node.js terminal tool (`CLI / TUI`) that deletes **only your own messages** on Discord across **multiple accounts you own**. It stores your manually entered tokens in a local **AES-256-GCM encrypted vault**, displays a live dashboard of all added accounts, and ships with a custom cute dolphin & rose logo.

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
  bati • Cute dolphin & rose  •  Local Encrypted Multi-Account Cleaner
```

- **License:** MIT (open source)
- **Platforms:** Windows, Linux, macOS
- **Runtime:** Node.js `>=18.17.0` (tested on Node.js `v24.21.0`)
- **Dependencies:** none (`0` npm packages)

---

## Table of Contents

1. [What bati Does and Does Not Do](#1-what-bati-does-and-does-not-do)
2. [Important Warnings — Read Before Use](#2-important-warnings--read-before-use)
3. [Requirements](#3-requirements)
4. [Installation](#4-installation)
5. [First Run & the Master Password](#5-first-run--the-master-password)
6. [How to Get Your Own Account Token](#6-how-to-get-your-own-account-token)
7. [Menu Reference — Every Option Explained](#7-menu-reference--every-option-explained)
8. [Safety Systems & Rate-Limit Handling](#8-safety-systems--rate-limit-handling)
9. [Changing the Master Password, Backup & Reset](#9-changing-the-master-password-backup--reset)
10. [Security Architecture](#10-security-architecture)
11. [Troubleshooting & FAQ](#11-troubleshooting--faq)
12. [Publishing This Project on GitHub](#12-publishing-this-project-on-github)

---

## 1. What bati Does and Does Not Do

**What it does:**
- Stores your manually pasted tokens in a **local encrypted vault** protected by a master password you choose (`AES-256-GCM` authenticated encryption + `scrypt` key derivation).
- Shows a **live account dashboard** for every account you added: username, global/display name, User ID, UTC account creation date (decoded from the snowflake), avatar URL, server count, DM count, MFA & email verification status, public flags, and token health.
- Deletes **only your own messages** (`m.author.id === yourUserId`) from the scopes and dates you choose, after running a **preview scan** and requiring an **exact typed confirmation**.

**What it never does:**
- **Never extracts tokens automatically** from Discord Desktop (`leveldb`), browser storage, or cookies. Automated local token extraction is credential theft and is not part of this tool.
- **Never sends, edits, reacts to, or pins messages**, changes profiles/settings, or joins/leaves servers. Network methods are hard-blocked to `GET` and `DELETE` only.
- **Never deletes other people's messages** — even in the same channel.
- **Never starts a web server or opens network ports**, never collects telemetry, and never sends your tokens anywhere except `https://discord.com`.
- **Never bypasses CAPTCHAs.** If Discord requests a CAPTCHA, the tool halts immediately.

---

## 2. Important Warnings — Read Before Use

1. **Self-bot risk (Discord Terms of Service):** Using a user token in scripts outside Discord's official client is considered a **self-bot** and **violates Discord's Terms of Service**. Consequences can include CAPTCHA challenges, temporary limits, or **permanent account suspension/bans**. You use this tool at your own risk.
2. **Deletion is permanent:** Deleted messages cannot be recovered by this tool or by Discord support. If you want a copy of your messages first, request Discord's official data export (**Settings → Data & Privacy → Request Data**) and **wait until you download it** before deleting anything.
3. **Master password is unrecoverable:** There is no cloud backup, reset link, or backdoor. If you forget your master password, the saved tokens in `vault.bin` cannot be decrypted (you can delete `vault.bin` and create a fresh vault, which does not affect your Discord accounts).
4. **Removing a token from the vault does not revoke it on Discord:** Option `[3]` only deletes the local encrypted entry. If a token may be compromised, **change that Discord account's password** — changing the password invalidates all existing user tokens immediately.
5. **Treat your token like your password:** Anyone with your token can access your account (bypassing 2FA until the token is invalidated). Never paste it into websites, bots, or screenshots.

---

## 3. Requirements

- **Node.js `18.17.0` or newer** (LTS `22` or `24` recommended). You do **not** need `npm install` because there are zero dependencies.
  - Check your version:
    ```bash
    node -v
    ```
  - Install Node.js LTS from `https://nodejs.org/` or via `winget`:
    ```powershell
    winget install --id OpenJS.NodeJS.LTS -e
    ```
- **A UTF-8 / ANSI-capable terminal:**
  - **Windows:** Windows Terminal or modern PowerShell is recommended. The included `BATI.cmd` sets `chcp 65001` automatically so colors and the logo render properly.
  - **Linux / macOS:** Any modern terminal emulator works out of the box.

---

## 4. Installation

### Option A — Download ZIP from GitHub (no git required)
1. On the GitHub repository page click **`Code` → `Download ZIP`**.
2. Extract the ZIP to a folder (for example your Desktop).
3. Open a terminal in that folder and run:
   ```bash
   node bati.js
   ```
   On Windows you can also simply double-click **`BATI.cmd`**.

### Option B — Clone with git
```bash
git clone https://github.com/<YOUR_USERNAME>/<REPO_NAME>.git
cd <REPO_NAME>
node bati.js --self-test
node bati.js
```
Replace `<YOUR_USERNAME>` and `<REPO_NAME>` with your actual GitHub username and repository name.

### Option C — Install globally as the `bati` command
From inside the project folder:
```bash
npm install -g .
bati
```
Run the offline self-test suite at any time with:
```bash
npm test
# or directly, without npm:
node bati.js --self-test
```

> **Windows PowerShell note (`npm.ps1` blocked by Execution Policy):**
> On default Windows installations, typing `npm test` inside PowerShell may fail with:
> `npm.ps1 cannot be loaded because running scripts is disabled on this system`.
> This is caused by Windows' default PowerShell script policy — you do **not** need to weaken your system security to use `bati`:
> - Run `node bati.js` and `node bati.js --self-test` directly (no `npm` required at all).
> - Or call the CMD shim instead: `npm.cmd test` or `npm.cmd install -g .` (works in PowerShell without policy changes).
> - Or run `npm` commands inside `Command Prompt (cmd)` instead of PowerShell.

### Linux / macOS helper script
You can also launch via:
```bash
./start.sh
# or make it executable first if needed:
chmod +x start.sh bati.js
./start.sh
```

---

## 5. First Run & the Master Password

When no vault exists yet, `bati` starts vault creation:
1. Enter `New master password:` — **minimum 8 characters**. While you type, only `*` is shown (never the actual characters).
2. Re-enter it at `Confirm master password:`.
3. The encrypted vault is **immediately saved to disk** and you enter the main menu.

### Input behavior (all masked prompts and normal prompts)
- Characters display as `*` when masked.
- **Backspace** deletes one character cleanly (supports Unicode code points).
- **`Ctrl+U`** clears the entire input line so you can start over.
- **`Ctrl+C` at any prompt** exits the program immediately with exit code `130` and restores the terminal's normal (non-raw) mode. (This differs from `Ctrl+C` during live deletion — see Section 7.)
- You get **3 attempts** to unlock an existing vault. After 3 failures it exits with `Too many wrong master password attempts.` (exit code `1`); you can simply reopen the program and try again.
- **Tip:** Make sure your keyboard layout is set to English (`ENG`) before typing your master password, so you don't accidentally include Arabic/non-Latin characters without realizing it.

### Where files are stored
| File | Windows | Linux / macOS | Contents |
|---|---|---|---|
| Encrypted vault `vault.bin` | `%LOCALAPPDATA%\bati-dolphin-cleaner\vault.bin` (typically `C:\Users\<you>\AppData\Local\bati-dolphin-cleaner\vault.bin`) | `~/.local/share/bati-dolphin-cleaner/vault.bin` | Tokens encrypted with AES-256-GCM. Zero plaintext tokens on disk. |
| Safe report `accounts-report-safe.json` | Same folder as above | Same folder as above | Written when you run `[1]` Dashboard. **Intentionally excludes all tokens.** |

The main menu header always shows the active vault path next to `Storage:`.

---

## 6. How to Get Your Own Account Token

Because `bati` never scrapes local app files, you copy the token of **your own** account yourself:

1. Open Discord in a web browser (`discord.com/app`) and log in to your account.
2. Press **`F12`** to open Developer Tools and click the **`Network`** tab.
3. Refresh the page (`F5`) and type `api` or `users` in the filter box.
4. Click any request sent to Discord (for example `users/@me` or `guilds`) and open the **`Headers`** tab.
5. Under **Request Headers**, find **`Authorization:`**. Its value is your account token (usually three dot-separated parts like `xxxxx.yyyyy.zzzzz`).

Paste only that value into `bati`'s masked prompt. Surrounding double quotes are stripped automatically; just don't include the word `Authorization` or the colon.

> To copy IDs (Server ID / Channel ID) easily inside Discord: enable **Settings → Advanced → Developer Mode**, then right-click a server, channel, or DM and choose **Copy ID**.

---

## 7. Menu Reference — Every Option Explained

Every option `[1]` through `[6]` finishes with `Press Enter to continue...` so you can read results and error messages at your own pace before the screen clears.

### `[1]` Account Dashboard — Live Account Info
Checks every saved account sequentially (600 ms pause between accounts) and prints a card for each:

- **Green `TOKEN ACTIVE`:** token is valid. Shows:
  - `User ID` — numeric snowflake ID.
  - `Tag / Display` — username (plus `#discriminator` for legacy accounts) and `global_name`.
  - `Created At` — exact account creation timestamp in `YYYY-MM-DD HH:mm:ss UTC`, computed from the snowflake epoch (`2015-01-01`).
  - `Avatar URL` — CDN URL printed as plain text only (the image itself is **never downloaded** by `bati`).
  - `Servers / DMs` — number of guilds returned by the first page (up to 200) and number of open DM/Group DM channels. Shows `n/a` if either auxiliary request fails.
  - `Security` — `MFA` (`ON`/`off`), `Email verified` (`yes`/`no`), and numeric `Flags`.
  - `Vault Status` — masked ID (first 4 and last 4 digits) and your custom label.
- **Red `TOKEN INVALID / EXPIRED (status)`:** token was revoked or expired (for example after a Discord password change). Shows your locally saved name, the snowflake creation date, and the error reason. Fix by re-adding it via `[2]`.
- If a username or global name changed on Discord, `bati` updates it in the encrypted vault automatically.
- If Discord returns a **CAPTCHA**, dashboard requests stop immediately for safety.
- Saves `accounts-report-safe.json` (without tokens) in the vault folder.

### `[2]` Add account — Add a New Account or Update a Token
1. Paste your token at `Token (hidden):` (input is masked and validated locally first).
   - Local format rules: length **20–300 characters**, **no whitespace**; surrounding `"` quotes are removed. Invalid input is rejected locally without making any network request.
2. `bati` verifies the token with Discord via `GET /users/@me` (and fetches summary info). If verification fails, **nothing is saved** and the reason is printed.
3. You are asked for an optional nickname (`Nickname`): type a friendly name or press Enter to leave it blank (uses username).
4. If an account with the **same Discord User ID** is already in your vault, its token and nickname are **updated in place** (no duplicates).

### `[3]` Remove account — Remove from Local Vault Only
- Choose the account number from the printed list, then type **`YES`** (uppercase, exact) to confirm. Anything else cancels.
- Only removes the entry from `vault.bin`. Does **not** touch your Discord account, messages, or active sessions on Discord.

### `[4]` Dry-Run Scan — Preview Without Deleting
Runs the exact same account, scope, and message scanning pipeline as live deletion, prints matched totals and sample previews, and ends with:
`Dry-run complete. Nothing was deleted.`

### `[5]` Delete Messages — Live Deletion With Safeguards
Uses the **same scanning preview first** and only begins deleting after a strict exact-count confirmation.

Both `[4]` and `[5]` share these prompts **in order**:

#### Step 1 — Account Selection
Prompt: `Accounts to include: "all" or numbers like 1,3 (Enter = all):`
- Press **Enter**, or type `all` / `a` → all saved accounts.
- Specific numbers separated by commas or spaces: `1,3` or `1 3`.
- Ranges or combinations: `2-5` or `1,3-5`.
- Non-numeric entries (`abc`) or selections resolving to zero valid accounts (e.g. `99` when you have 2 accounts) cancel with `Invalid selection.`

#### Step 2 — Scope (Where to Scan)
| Choice | Scope | Details |
|---|---|---|
| `[1]` (default on Enter) | **Direct Messages only** (DMs + Group DMs) | Scans DM channels (`type 1`) and Group DMs (`type 3`) currently in your Discord DM list. Older closed DMs that aren't in your DM list won't appear unless opened first (or targeted directly via `[4]` with the DM channel ID). |
| `[2]` | **One specific Server (Guild)** | Enter a numeric Server ID (5–25 digits). Only channels inside that guild are collected; if the account is not in that server, 0 channels are found. |
| `[3]` | **EVERYTHING** (all servers + all DMs) | Requires typing **`ALL`** (uppercase, exact) to confirm. Collects all text channels, announcement channels, and accessible threads (types `0`, `5`, `10`, `11`, `12`) across all joined servers plus DMs, deduplicated by channel ID. Large accounts may take a long time to scan. |
| `[4]` | **One specific Channel or DM ID** | Enter a numeric channel/DM snowflake (5–25 digits). The fastest, cleanest way to clean a single conversation. |

#### Step 3 — Date Filter
Match messages **older than** a given number of days:
- `[1]` **All dates** (default on Enter)
- `[2]` **Older than 7 days**
- `[3]` **Older than 30 days**
- `[4]` **Older than 90 days**
- `[5]` **Custom days:** enter a positive integer `1`–`19999` (e.g. `14` deletes messages sent more than 14 days ago).
  - If you enter an invalid value (`0`, negative, non-numeric), `bati` prints `Invalid days value.` and **aborts** — it never silently falls back to "all dates".

> **How the date math works:** cutoff = `Date.now() - days * 86400000`. A message matches only if its timestamp is **strictly earlier** than `cutoff` (`t < cutoffMs`). Since Discord serves message history newest-first via `before` pagination, `bati` may have to page past recent messages to reach older ones — this is normal.

#### Step 4 — Max History Pages Per Channel
Prompt: `Max message-history pages (100 msgs/page) per channel? 0 = unlimited (default 0):`
- Enter `0` (or press Enter) to scan the full history (unlimited pages).
- Enter `2` to scan only the **latest 200 messages** per channel (useful for cleaning recent activity quickly without paging years of history).
- Non-numeric input is treated as `0` (unlimited). Values are capped at `100000` pages.

#### Step 5 — Delete Delay
Prompt: `Delay between deletions in ms (min 800, default 1300):`
- Press Enter for the default **`1300` ms** (1.3 seconds between deletions).
- Minimum enforced delay is **`800` ms** (entering less is automatically raised to `800`); maximum is `60000` ms.
- **In Dry-Run (`[4]`):** this value is not used because nothing is deleted. Scan pacing uses fixed polite delays (550 ms between pages of the same channel, 450 ms between channels, 350 ms between guild pages, 300 ms between guild channel lists).

#### Step 6 — Token Validation & Scanning
- Every selected account is checked via `GET /users/@me` to confirm its token works and to record its authoritative `meId`.
- Accounts with invalid tokens print `✗` and are skipped; valid ones print `✓`. If no valid accounts remain, the flow ends safely.
- Channel scanning:
  - Channels where message history is inaccessible (`403` or `404`) are skipped cleanly.
  - Only messages whose `author.id` equals your verified `meId` (and that pass the date filter) are collected. Message contents are sanitized before previewing.
  - After scanning, each account prints its total matched count, channel count, and up to 6 short sample previews.
- **Golden safety rule:** If scanning stops early because of **CAPTCHA** or **persistent HTTP 429 rate limiting**, live deletion **never starts** — even if you selected `[5]`. Nothing is deleted.

#### Step 7 — Exact Confirmation & Live Execution (`[5]` only)
- If `TOTAL MATCHED MESSAGES` is `0`, the flow ends with `No messages matched filters. Nothing to do.` without asking for confirmation.
- Otherwise a red warning appears showing the exact count, and you must type:
  ```text
  DELETE <N>
  ```
  For example `DELETE 142`. `DELETE` must be uppercase, followed by a single space and the exact number. Any mismatch (`delete 142`, `DELETE 140`, `yes`, etc.) cancels immediately with nothing deleted.

**During live deletion:**
- Accounts are processed **one at a time** (never in parallel), then channels, then messages, with your configured `delayMs` sleep between deletions.
- `HTTP 200`, `204`, and `404` (already gone) count as deleted; other errors increment `failed` and a consecutive-failure counter.
- A live progress line updates after every 5 processed messages and per-account totals print at the end of each account, followed by an overall summary.

**Stopping a live run cleanly:**
Press **`q`** (or `Q`) or **`Ctrl+C`** at any time during deletion:
- Unlike `Ctrl+C` at menus (which exits immediately), during live deletion `Ctrl+C` sets a graceful stop flag — `bati` finishes only the single in-flight HTTP request, exits all loops, restores terminal raw mode in a `finally` block, and prints a final summary showing why it stopped.

### `[6]` Change master password
1. Prompts for your current master password and verifies it by decrypting the vault file from disk.
2. Prompts for a new master password (minimum 8 characters) and a confirmation. Must differ from the current password.
3. Re-encrypts the vault with a brand-new random salt and IV using atomic `fsync` + rename. If saving fails, the previous password reference in memory is restored.

### `[0]` Lock & Exit
Clears the in-memory account list and password reference (`vault.data.accounts = []`, `vault.password = ''`), prints `Locked. Bye from bati.`, and exits.

---

## 8. Safety Systems & Rate-Limit Handling

These protections are built in to reduce account risk (though ToS risk can never be eliminated):

1. **HTTP 429 automatic backoff:** On a `429` response, `bati` reads `retry_after` and sleeps `retry_after * 1000 + 500` ms (clamped to `1s`–`120s`), then retries — up to **6 attempts** per request. If a request still fails with 429 after all backoffs, it returns `rateLimited` and **stops the entire run immediately**.
2. **Hard stop on CAPTCHA (no bypass):** Any response containing `captcha_key`, `captcha_sitekey`, or error code `60003` is treated as CAPTCHA and halts the current operation **immediately** — during token verification, dashboard, channel listing, scanning, or deletion.
3. **Mid-run HTTP 401 handling:** If Discord invalidates a token mid-operation, `bati` stops using that token and moves on to the next account instead of hammering Discord with dead requests.
4. **Circuit breaker on consecutive failures:** **5 consecutive deletion errors** (excluding 401/429/CAPTCHA which have their own handlers) triggers `ABORT SAFETY` and stops everything to avoid triggering anti-spam systems.
5. **Redirect blocking (`redirect: 'error'`):** Every `fetch` rejects HTTP redirects instead of following them, so your `Authorization` header can never be forwarded to another origin.

### Practical Tips to Stay Under the Radar
- Always test on **one account, one channel/DM, and Dry-Run (`[4]`)** before touching large scopes.
- Avoid mass-deleting thousands of messages in a single burst on a new or unverified account; try a small batch first (`Max pages = 1` or a single DM).
- Keep deletion delay at `1300`–`2000` ms (or higher) for large runs.
- Don't run heavy cleaning while actively messaging on the same account in the official client.

---

## 9. Changing the Master Password, Backup & Reset

### Backup your vault
`vault.bin` is fully encrypted (AES-256-GCM), so you can safely copy it to a USB drive or another folder for backup. To move your saved accounts to another computer, copy `vault.bin` into that computer's vault folder (see the table in Section 5) and unlock it with the same master password.

### Completely reset a forgotten vault
1. Close `bati`.
2. Delete `vault.bin` at the path listed in Section 5.
3. Start `bati` again — it will offer to create a fresh master password and empty vault.

Deleting `vault.bin` only removes saved tokens from your computer; it does **not** delete your Discord accounts or their messages, and it does **not** revoke the tokens on Discord's servers.

---

## 10. Security Architecture

`bati` is built to be hardened against common attack classes in local CLIs and credential tools (see `SECURITY.md` for the full threat model and responsible-disclosure instructions):

- **Authenticated encryption at rest:** `AES-256-GCM` with `scrypt` key derivation (`N=16384, r=8, p=1`, `maxmem` 64 MB), random 16-byte salt and 12-byte IV per write, and 16-byte authentication tags that reject both wrong passwords and tampered ciphertext. GCM IVs are never reused for the same key.
- **Raw-mode input masking (no `readline` echo leak):** Modern Node.js uses internal symbols (`Symbol(_writeToOutput)`) for `readline` echo, so overriding the legacy `_writeToOutput` method silently fails and leaks typed secrets in plaintext. `bati` bypasses `readline` for input entirely, reading raw `keypress` events and writing `*` itself — proven by automated tests asserting zero plaintext leakage.
- **Zero dependencies & no shell execution:** Built only on Node built-ins (`fs`, `path`, `os`, `crypto`, `readline`) and native `fetch`. Never invokes `child_process` or a shell, so OS command injection is not possible. No HTTP server is ever started.
- **Strict endpoint & method allowlists:**
  - Origin is hardcoded to `https://discord.com` with `/api/v10`.
  - Endpoints must match a strict character regex and cannot contain `..`, `//`, `\`, or `%2e`.
  - Only `GET` and `DELETE` methods are allowed (`POST`, `PUT`, `PATCH`, etc. throw before `fetch` runs).
  - `redirect: 'error'` prevents credential leakage via redirects.
  - Requests time out after 30 seconds via `AbortSignal.timeout(30000)`.
- **Terminal escape-injection protection:** All strings from Discord (usernames, server names, channel names, message previews, API error messages) pass through `stripControl` / `safeText`, which strip ANSI CSI, OSC sequences, C0/C1 control characters, and Unicode bidirectional-override characters that could spoof displayed text.
- **No token leakage:** Tokens are never printed, are redacted from error strings (`redactSecrets`), and are excluded from `accounts-report-safe.json`. Avatars are printed only as URLs, never fetched.
- **Memory hygiene & atomic writes:** Derived encryption keys and plaintext buffers are zeroed (`Buffer.fill(0)`) after use. Vault files are written to a random `.tmp` file with `0600` mode, `fsync`'d, renamed atomically, and left with `0700` directory permissions where supported.

Run the built-in test suite to verify these guarantees on your own machine:
```bash
node bati.js --self-test
```
It runs 36 offline checks (encryption round-trip, wrong-password rejection, ciphertext/tag tamper rejection, password rotation, snowflake math, ANSI/C1/bidi sanitization, endpoint/method guards, secret redaction, selection parsing, and banner integrity).

---

## 11. Troubleshooting & FAQ

| Error or symptom | Cause | Solution |
|---|---|---|
| `Node.js was not found in PATH` when opening `BATI.cmd` | Node.js not installed or missing from `PATH` | Install Node LTS from `https://nodejs.org/`, then close and reopen the terminal window |
| `npm.ps1 cannot be loaded because running scripts is disabled on this system` | Default Windows PowerShell policy blocks `.ps1` scripts | Run `node bati.js` directly, or use `npm.cmd` (e.g. `npm.cmd test`) in PowerShell, or use `cmd` |
| `Wrong password or corrupted vault.` | Wrong password (check Caps Lock / Arabic keyboard layout) or damaged file | Re-type carefully using English input layout. You have 3 attempts per launch |
| `Too many wrong master password attempts.` | 3 wrong password attempts in a row | Reopen the program. If you truly forgot it, delete `vault.bin` to start fresh |
| `Could not initialize vault after 3 attempts.` | Master password shorter than 8 characters or mismatched 3 times during creation | Restart and enter matching 8+ character passwords |
| `Invalid token format (length 20-300, no spaces).` | Pasted string is too short/long or contains spaces/newlines | Copy only the raw token value, with no spaces and without the word `Authorization` |
| `Verification failed:` during `[2]` | Invalid/expired token (`401`), or Discord returned a CAPTCHA | Log in to the official Discord client/site first, grab a fresh token, and don't retry rapidly on CAPTCHA |
| `TOKEN INVALID / EXPIRED` in Dashboard | Password was changed on Discord or session logged out | Re-add the account via `[2]` with a fresh token (updates in place) |
| `STOP: CAPTCHA triggered...` | Discord flagged automated activity and wants human verification | Intended safety stop. Open official Discord, complete verification yourself, and use the account normally for a while before retrying |
| `Persistent HTTP 429 rate limit...` | Hit Discord's rate limit repeatedly | Wait at least an hour, then retry with a higher `Delay` (e.g. `2000`–`3000` ms) and a smaller scope |
| `ABORT SAFETY: 5 consecutive deletion errors` | Repeated delete failures (channel permissions lost mid-run, archived/locked threads, or Discord anti-spam blocks) | Open the channel manually and verify you can delete a message there; try a smaller scope with a longer delay |
| Old messages in a DM don't appear | DM was closed in your sidebar, or is deeper than `Max pages` | Use scope `[4] One specific Channel or DM ID` with the DM's channel ID and `Max pages = 0` |
| Logo / colors show broken characters | Terminal doesn't support UTF-8 / ANSI | Use Windows Terminal on Windows, or run `chcp 65001` first; ensure you're running in a real terminal (not inside a non-UTF-8 wrapper) |

---

## 12. Publishing This Project on GitHub

### Repository Layout
Your clean, GitHub-ready project folder is `bati-cleaner`:

```text
bati-cleaner/
├── .gitattributes                  # Enforces LF line endings (CRLF for .cmd) across platforms
├── .gitignore                      # Blocks vault.bin, safe reports, logs, node_modules from git
├── bati.js                         # Complete standalone application (with Node shebang)
├── BATI.cmd                        # Double-click launcher for Windows
├── start.sh                        # Launcher script for Linux / macOS
├── package.json                    # Package metadata, npm scripts (start/test), bin entry
├── LICENSE                         # MIT license
├── README.md                       # This guide
├── SECURITY.md                     # Security policy & threat model
└── .github/
    └── workflows/
        └── self-test.yml           # GitHub Actions CI (3 OSes × 3 Node versions)
```

### Why This Repo Is Clean for GitHub Policies
Open-source tools that delete a user's **own** messages with **manually supplied** tokens are common and allowed on GitHub. There is no token-stealing/scraping code, no malware, and no spam automation on GitHub infrastructure itself. Two rules to keep it that way:
- **Never commit `vault.bin`** or any real token into issues, PRs, or screenshots (`.gitignore` already blocks `vault.bin`).
- The included GitHub Actions workflow **only runs offline `--self-test`** — it never connects to Discord, never uses secrets, and declares minimal `permissions: contents: read`.

### Method 1 — Upload via GitHub Web UI (no software to install)
Since `git` is not currently installed on your computer, you can publish in ~2 minutes using only your browser:

1. Go to `https://github.com` and sign in (or create a free account).
2. Open `https://github.com/new` (or click `+` in the top-right corner → **`New repository`**).
3. Fill in:
   - **Repository name:** `bati-cleaner`
   - **Description:** `Local encrypted Discord multi-account message cleaner (own messages only) with a cute dolphin & rose TUI. Zero dependencies.`
   - Choose **Public** (anyone can view and use it) or **Private** (only you can see it).
   - **Leave unchecked** `Add a README file`, `Add .gitignore`, and `Choose a license` — we already created all of them locally, and checking them would cause merge conflicts during upload.
4. Click **`Create repository`**.
5. On the next page click the link **`uploading an existing file`**.
6. Open your local folder (`bati-cleaner`) in Windows File Explorer:
   - Press `Ctrl+A` to select **everything inside the folder** (all files plus `.github`).
   - Drag and drop them into the GitHub upload page. Confirm `.gitignore`, `.gitattributes`, and the `.github` folder appear in the upload list before committing.
7. Click **`Commit changes...`** and confirm **`Commit changes`**.
8. **Enable automatic CI tests (optional but recommended):** Open the **`Actions`** tab at the top of your repository. If GitHub shows a security prompt about workflows, click **`I understand my workflows, go ahead and enable them`**. Your `self-test` workflow will run automatically on every future push across Windows, Ubuntu, and macOS on Node 20, 22, and 24.

### Method 2 — Git + GitHub CLI via `winget` (best for future updates)
If you plan to update the code or push new versions regularly, installing the official tools once makes every future update a single command:

1. Install Git and the GitHub CLI in PowerShell, then **close and reopen PowerShell** afterward so `PATH` refreshes:
   ```powershell
   winget install --id Git.Git -e --source winget
   winget install --id GitHub.cli -e --source winget
   ```
2. In a fresh PowerShell window, set your Git identity (replace with your real GitHub username and email):
   ```powershell
   git config --global user.name "YOUR_GITHUB_USERNAME"
   git config --global user.email "YOUR_GITHUB_EMAIL"
   ```
3. Initialize and push your repository:
   ```powershell
   cd bati-cleaner
   git init
   git branch -M main
   git add .
   git status   # verify only project files are staged — never vault.bin
   git commit -m "Initial release: bati v1.0.0"
   gh auth login
   gh repo create bati-cleaner --public --source=. --remote=origin --push
   ```
   - During `gh auth login`, choose `GitHub.com` → `HTTPS` → `Login with a web browser` so authentication happens securely in your browser without typing your GitHub password into the terminal.
   - If you want a private repository, replace `--public` with `--private`.

### Method 3 — GitHub Desktop (graphical interface)
1. Install GitHub Desktop:
   ```powershell
   winget install --id GitHub.GitHubDesktop -e
   ```
2. Open GitHub Desktop and sign in to your GitHub account.
3. Go to **`File` → `Add local repository...`** and select your `bati-cleaner` folder. If it says the directory is not a Git repository, click **`create a repository`** — it initializes git in place without deleting any files.
4. Click **`Publish repository`** at the top. Uncheck **`Keep this code private`** if you want it Public, then click **`Publish repository`**.

### Pushing Future Updates
- **Via Web UI:** Open the file on GitHub → click the pencil (edit) icon, edit, and `Commit changes`. Or click `Add file` → `Upload files` and drop an updated file to overwrite it. Bump `"version"` in `package.json` when you make meaningful releases.
- **Via git:**
  ```powershell
  git add .
  git commit -m "Describe your change here"
  git push
  ```
- **Creating a downloadable Release:** In your repository, click **`Releases`** (right sidebar) → **`Create a new release`** → create a new tag like `v1.0.0` → set title `bati v1.0.0` and describe what's new → **`Publish release`**. GitHub automatically generates clean source-code ZIP archives for every tagged release.

## License

MIT License — free to use, modify, and distribute. See [`LICENSE`](LICENSE).
