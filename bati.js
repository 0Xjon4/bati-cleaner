#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const readline = require('readline');

const APP_NAME = 'bati';
const APP_DIR = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), '.local', 'share'), 'bati-dolphin-cleaner');
const VAULT_FILE = path.join(APP_DIR, 'vault.bin');
const REPORT_FILE = path.join(APP_DIR, 'accounts-report-safe.json');
const API_ORIGIN = 'https://discord.com';
const API_PREFIX = '/api/v10';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const ALLOWED_METHODS = new Set(['GET', 'DELETE']);

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  bcyan: '\x1b[96m',
  pink: '\x1b[95m',
  bpink: '\x1b[95;1m',
  red: '\x1b[91m',
  green: '\x1b[92m',
  yellow: '\x1b[93m',
  white: '\x1b[97m',
  gray: '\x1b[90m',
  bgblue: '\x1b[44;97;1m',
};

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const isTTY = !!process.stdin.isTTY;

function stripControl(s) {
  return String(s ?? '')
    .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
    .replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, '')
    .replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, ' ');
}
function safeText(s, maxLen = 120) {
  const cleaned = stripControl(s).replace(/\s+/g, ' ').trim();
  return cleaned.length > maxLen ? cleaned.slice(0, Math.max(1, maxLen - 1)) + '…' : cleaned;
}
function snowflakeDate(id) {
  try {
    if (!/^\d{1,25}$/.test(String(id))) return 'unknown';
    const ms = Number((BigInt(String(id)) >> 22n) + 1420070400000n);
    const d = new Date(ms);
    return isNaN(d.getTime()) ? 'unknown' : d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  } catch { return 'unknown'; }
}
function validSnowflake(v) { return /^\d{5,25}$/.test(String(v || '').trim()); }

function validEndpoint(endpoint) {
  if (typeof endpoint !== 'string') return false;
  if (!/^\/[A-Za-z0-9\/_@.-]+(\?[A-Za-z0-9_=&%.-]+)?$/.test(endpoint)) return false;
  if (endpoint.includes('..') || endpoint.startsWith('//') || endpoint.toLowerCase().includes('%2e') || endpoint.includes('\\')) return false;
  return true;
}

function dolphinArt() {
  const W = 46, H = 15, CX = 20;
  const g = Array.from({ length: H }, () => Array.from({ length: W }, () => ({ ch: ' ', c: '' })));
  const put = (r, c, s, color = 'bcyan') => {
    for (let i = 0; i < s.length; i++) if (g[r] && g[r][c + i]) g[r][c + i] = { ch: s[i], c: color };
  };
  const centerPut = (r, s, c) => put(r, CX - Math.floor(s.length / 2), s, c);
  centerPut(0, ',-.-,', 'pink');
  centerPut(1, '( ( ) )', 'pink');
  centerPut(2, "'.-'", 'pink');
  centerPut(3, '\\  |  /', 'green');
  centerPut(4, '\\ | /', 'green');
  const Ls = [14, 12, 11, 10, 10, 10, 10, 11, 12, 13];
  for (let i = 0; i < Ls.length; i++) {
    const r = 5 + i, L = Ls[i], R = 2 * CX - L;
    if (i === 0) {
      put(r, L, '.' + "'".repeat(R - L) + '.', 'bcyan');
      put(r, CX, '|', 'green');
    } else if (i === Ls.length - 1) {
      put(r, L, "'" + '_'.repeat(R - L - 1) + "'", 'bcyan');
    } else if (i === 1) {
      put(r, L, '/', 'bcyan');
      put(r, R, '\\', 'bcyan');
    } else {
      put(r, L, '|', 'bcyan');
      put(r, R, '|', 'bcyan');
    }
  }
  put(7, 30, '---.', 'bcyan');
  put(8, 30, '    \\', 'bcyan');
  put(9, 30, '   /', 'bcyan');
  put(10, 30, ' _/', 'bcyan');
  put(10, 7, '.--', 'bcyan');
  put(11, 8, '\\__/', 'bcyan');
  put(8, 12, '~', 'pink');
  put(8, 14, '•', 'bcyan');
  put(8, 22, '•', 'bcyan');
  put(8, 24, '~', 'pink');
  put(9, 18, '‿', 'bcyan');
  put(3, 27, '<3', 'pink');
  put(5, 30, '<3', 'pink');

  const out = [];
  for (let r = 0; r < H; r++) {
    let s = '', cur = null;
    for (let c = 0; c < W; c++) {
      const cell = g[r][c];
      if (cell.ch === ' ') {
        if (cur) { s += C.reset; cur = null; }
        s += ' ';
      } else {
        if (cell.c !== cur) { if (cur) s += C.reset; s += C[cell.c]; cur = cell.c; }
        s += cell.ch;
      }
    }
    out.push(s.trimEnd() ? s + C.reset : '');
  }
  return out;
}

function banner() {
  console.log('');
  for (const line of dolphinArt()) console.log('  ' + line);
  console.log(`  ${C.bpink}██████╗  █████╗ ████████╗██╗${C.reset}`);
  console.log(`  ${C.bpink}██╔══██╗██╔══██╗╚══██╔══╝██║${C.reset}`);
  console.log(`  ${C.bpink}██████╔╝███████║   ██║   ██║${C.reset}`);
  console.log(`  ${C.bpink}██╔══██╗██╔══██║   ██║   ██║${C.reset}`);
  console.log(`  ${C.bpink}██████╔╝██║  ██║   ██║   ██║${C.reset}`);
  console.log(`  ${C.bpink}╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚═╝${C.reset}`);
  console.log(`  ${C.bcyan}bati${C.reset} ${C.gray}•${C.reset} ${C.cyan}Cute dolphin & rose  •  Local Encrypted Multi-Account Cleaner${C.reset}`);
  console.log(`  ${C.gray}────────────────────────────────────────────────────────────────────${C.reset}\n`);
}

class EofError extends Error {}

const nonTty = { init: false, buf: '', lines: [], waiters: [], ended: false };
function ensureNonTtyReader() {
  if (nonTty.init) return;
  nonTty.init = true;
  process.stdin.setEncoding('utf8');
  const flush = () => {
    while (nonTty.waiters.length) {
      const fn = nonTty.waiters[0];
      const done = fn();
      if (done) nonTty.waiters.shift();
      else break;
    }
  };
  process.stdin.on('data', chunk => {
    nonTty.buf += chunk;
    let idx;
    while ((idx = nonTty.buf.indexOf('\n')) >= 0) {
      nonTty.lines.push(nonTty.buf.slice(0, idx).replace(/\r$/, ''));
      nonTty.buf = nonTty.buf.slice(idx + 1);
    }
    flush();
  });
  process.stdin.on('end', () => {
    if (nonTty.buf.length) {
      nonTty.lines.push(nonTty.buf.replace(/\r$/, ''));
      nonTty.buf = '';
    }
    nonTty.ended = true;
    flush();
  });
}

function ask(question, mask = false) {
  if (!isTTY) {
    ensureNonTtyReader();
    process.stdout.write(question);
    return new Promise((resolve, reject) => {
      const tryPop = () => {
        if (nonTty.lines.length) { resolve(String(nonTty.lines.shift()).trim()); return true; }
        if (nonTty.ended) { reject(new EofError('Input closed')); return true; }
        return false;
      };
      if (!tryPop()) nonTty.waiters.push(tryPop);
    });
  }

  return new Promise(resolve => {
    let buf = '';
    const promptLen = question.replace(/\x1b\[[0-9;]*m/g, '').length;
    const cleanup = () => {
      process.stdin.removeListener('keypress', onKeypress);
      try { if (process.stdin.isTTY) process.stdin.setRawMode(false); } catch {}
    };
    const onKeypress = (str, key = {}) => {
      if (key.ctrl && key.name === 'c') {
        cleanup();
        process.stdout.write('\n');
        process.exit(130);
      }
      if (key.name === 'return' || key.name === 'enter' || str === '\r' || str === '\n') {
        cleanup();
        process.stdout.write('\n');
        resolve(String(buf).trim());
        return;
      }
      if (key.name === 'backspace' || str === '\u007f' || str === '\b') {
        if (buf.length) {
          const chars = Array.from(buf);
          chars.pop();
          buf = chars.join('');
          process.stdout.write('\b \b');
        }
        return;
      }
      if (key.ctrl && key.name === 'u') {
        if (buf.length) {
          const width = Math.min(200, promptLen + Array.from(buf).length + 4);
          buf = '';
          process.stdout.write('\r' + ' '.repeat(width) + '\r' + question);
        }
        return;
      }
      if (!str || key.ctrl || key.meta) return;
      if (['up', 'down', 'left', 'right', 'escape', 'tab', 'home', 'end', 'pageup', 'pagedown', 'delete', 'insert', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12'].includes(key.name)) return;
      const printable = String(str).replace(/[\x00-\x1f\x7f-\x9f]/g, '');
      if (!printable) return;
      buf += printable;
      process.stdout.write(mask ? '*'.repeat(Array.from(printable).length) : printable);
    };

    process.stdout.write(question);
    readline.emitKeypressEvents(process.stdin);
    try { process.stdin.setRawMode(true); } catch {}
    process.stdin.resume();
    process.stdin.on('keypress', onKeypress);
  });
}

function pauseScreen() { return ask(`${C.gray}Press Enter to continue...${C.reset} `); }

function deriveKey(password, saltBuf) {
  return crypto.scryptSync(String(password), saltBuf, 32, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
}

function encryptVaultData(obj, password) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = deriveKey(password, salt);
  try {
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const plain = Buffer.from(JSON.stringify(obj), 'utf8');
    const enc = Buffer.concat([cipher.update(plain), cipher.final()]);
    const tag = cipher.getAuthTag();
    plain.fill(0);
    return JSON.stringify({
      v: 1,
      app: APP_NAME,
      kdf: 'scrypt:16384:8:1',
      cipher: 'aes-256-gcm',
      salt: salt.toString('hex'),
      iv: iv.toString('hex'),
      tag: tag.toString('hex'),
      data: enc.toString('hex'),
    }, null, 2);
  } finally { key.fill(0); }
}

function decryptVaultData(raw, password) {
  const box = JSON.parse(raw);
  if (!box || box.v !== 1 || box.kdf !== 'scrypt:16384:8:1' || box.cipher !== 'aes-256-gcm') throw new Error('Unsupported vault format');
  for (const k of ['salt', 'iv', 'tag', 'data']) {
    if (typeof box[k] !== 'string' || !/^[0-9a-f]+$/i.test(box[k]) || box[k].length % 2 !== 0) throw new Error('Corrupt vault file');
  }
  const salt = Buffer.from(box.salt, 'hex');
  const iv = Buffer.from(box.iv, 'hex');
  const tag = Buffer.from(box.tag, 'hex');
  const data = Buffer.from(box.data, 'hex');
  if (salt.length !== 16 || iv.length !== 12 || tag.length !== 16 || !data.length) throw new Error('Corrupt vault file');
  const key = deriveKey(password, salt);
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(data), decipher.final()]);
    const obj = JSON.parse(dec.toString('utf8'));
    dec.fill(0);
    if (!obj || !Array.isArray(obj.accounts)) throw new Error('Invalid vault contents');
    for (const a of obj.accounts) {
      if (!a || typeof a.token !== 'string' || !a.id) throw new Error('Invalid vault account entry');
    }
    return obj;
  } finally { key.fill(0); }
}

function atomicWriteSecure(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  const tmp = filePath + '.tmp.' + crypto.randomBytes(4).toString('hex');
  try {
    const fd = fs.openSync(tmp, 'w', 0o600);
    try {
      fs.writeSync(fd, content, 'utf8');
      fs.fsyncSync(fd);
    } finally { fs.closeSync(fd); }
    try { fs.chmodSync(tmp, 0o600); } catch {}
    fs.renameSync(tmp, filePath);
    try { fs.chmodSync(filePath, 0o600); } catch {}
  } catch (err) {
    try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
    throw err;
  }
}

function createVaultObject(masterPassword, existing) {
  if (existing) return { data: existing, password: masterPassword, dirty: false };
  return { data: { accounts: [] }, password: masterPassword, dirty: false };
}

function saveVault(vault) {
  const encrypted = encryptVaultData(vault.data, vault.password);
  atomicWriteSecure(VAULT_FILE, encrypted);
  vault.dirty = false;
}

async function unlockVault() {
  banner();
  if (!fs.existsSync(VAULT_FILE)) {
    console.log(`${C.cyan}First run: no encrypted vault found at:${C.reset}\n  ${VAULT_FILE}\n`);
    console.log('Create a Master Password to encrypt your saved account tokens on disk.');
    console.log(`${C.yellow}Minimum 8 characters. Never lose it — it cannot be recovered.${C.reset}\n`);
    for (let i = 0; i < 3; i++) {
      const p1 = await ask('New master password: ', true);
      if (p1.length < 8) { console.log(`${C.red}Too short (min 8 chars).${C.reset}`); continue; }
      const p2 = await ask('Confirm master password: ', true);
      if (p1 !== p2) { console.log(`${C.red}Passwords do not match.${C.reset}`); continue; }
      const fresh = createVaultObject(p1, null);
      saveVault(fresh);
      console.log(`${C.green}Encrypted vault created and saved.${C.reset}\n`);
      return fresh;
    }
    throw new Error('Could not initialize vault after 3 attempts.');
  }

  for (let attempt = 1; attempt <= 3; attempt++) {
    const raw = fs.readFileSync(VAULT_FILE, 'utf8');
    const pw = await ask(`Master password (attempt ${attempt}/3): `, true);
    try {
      const data = decryptVaultData(raw, pw);
      console.log(`${C.green}Vault unlocked.${C.reset} (${data.accounts.length} saved account(s))\n`);
      return createVaultObject(pw, data);
    } catch {
      console.log(`${C.red}Wrong password or corrupted vault.${C.reset}`);
    }
  }
  throw new Error('Too many wrong master password attempts.');
}

function redactSecrets(str, extraTokens = []) {
  let s = String(str || '');
  for (const t of extraTokens) if (t) s = s.split(String(t)).join('<redacted>');
  return safeText(s, 300);
}

class DiscordClient {
  constructor(token) {
    this.token = token;
    this.apiCalls = 0;
  }

  async request(endpoint, method = 'GET') {
    if (!ALLOWED_METHODS.has(method)) throw new Error('Method not allowed: only GET and DELETE are permitted');
    if (!validEndpoint(endpoint)) throw new Error('Invalid API endpoint');
    const url = API_ORIGIN + API_PREFIX + endpoint;
    let lastErr = null;
    let lastStatus = 0;
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        this.apiCalls++;
        const res = await fetch(url, {
          method,
          headers: { Authorization: this.token, 'User-Agent': UA, Accept: 'application/json' },
          signal: AbortSignal.timeout(30000),
          redirect: 'error',
        });
        lastStatus = res.status;
        const txt = await res.text();
        let j = null;
        try { j = txt ? JSON.parse(txt) : null; } catch {}

        if (j && (j.captcha_key || j.captcha_sitekey || j.code === 60003)) {
          return { ok: false, status: res.status, captcha: true, json: j, error: 'CAPTCHA requested by Discord — stopped immediately.' };
        }
        if (res.status === 429) {
          const ra = (j && Number.isFinite(Number(j.retry_after))) ? Number(j.retry_after) : (Number(res.headers.get('retry-after')) || 5);
          const waitMs = Math.max(1000, Math.min(120000, Math.ceil(ra * 1000) + 500));
          await sleep(waitMs);
          continue;
        }
        return { ok: res.ok, status: res.status, json: j, error: j ? redactSecrets(j.message, [this.token]) : safeText(res.statusText, 200) };
      } catch (err) {
        lastErr = err;
        if (attempt < 5) await sleep(1500 * (attempt + 1));
      }
    }
    if (lastStatus === 429) return { ok: false, status: 429, rateLimited: true, error: 'Persistent HTTP 429 rate limit after 6 backoffs — stopping safely.' };
    return { ok: false, status: lastStatus, error: 'Network error after retries: ' + redactSecrets(lastErr?.message || 'unknown', [this.token]) };
  }

  async fetchSelf() { return this.request('/users/@me'); }

  async fetchAccountSummary() {
    const me = await this.fetchSelf();
    if (!me.ok || !me.json?.id) return { valid: false, error: me.error || `HTTP ${me.status}`, status: me.status, captcha: !!me.captcha };
    const u = me.json;
    const [guildsR, dmsR] = await Promise.all([
      this.request('/users/@me/guilds?limit=200'),
      this.request('/users/@me/channels'),
    ]);
    const avatar = u.avatar
      ? `https://cdn.discordapp.com/avatars/${encodeURIComponent(u.id)}/${encodeURIComponent(u.avatar)}.${String(u.avatar).startsWith('a_') ? 'gif' : 'png'}?size=256`
      : (u.discriminator && u.discriminator !== '0' ? `https://cdn.discordapp.com/embed/avatars/${Number(u.discriminator) % 5}.png` : 'https://cdn.discordapp.com/embed/avatars/0.png');
    return {
      valid: true,
      id: String(u.id),
      username: u.username,
      globalName: u.global_name || '',
      discriminator: u.discriminator || '0',
      avatar,
      flags: u.public_flags || u.flags || 0,
      bannerColor: u.banner_color || null,
      accentColor: u.accent_color || null,
      mfaEnabled: !!u.mfa_enabled,
      verifiedEmail: !!u.verified,
      createdAt: snowflakeDate(u.id),
      guildCount: guildsR.ok && Array.isArray(guildsR.json) ? guildsR.json.length : 'n/a',
      dmCount: dmsR.ok && Array.isArray(dmsR.json) ? dmsR.json.filter(c => c.type === 1 || c.type === 3).length : 'n/a',
    };
  }

  async getGuilds() {
    const out = [];
    let before = null;
    for (let page = 0; page < 50; page++) {
      const q = before ? `?before=${encodeURIComponent(before)}&limit=100` : '?limit=100';
      const r = await this.request('/users/@me/guilds' + q);
      if (r.captcha || r.rateLimited || r.status === 401) {
        const err = new Error(r.captcha ? 'CAPTCHA during guild list' : (r.rateLimited ? 'Rate limit during guild list' : 'Token unauthorized'));
        err.captcha = !!r.captcha;
        err.rateLimited = !!r.rateLimited;
        err.unauthorized = r.status === 401;
        throw err;
      }
      if (!r.ok || !Array.isArray(r.json)) break;
      out.push(...r.json);
      if (r.json.length < 100) break;
      before = r.json[r.json.length - 1].id;
      if (!validSnowflake(before)) break;
      await sleep(350);
    }
    return out;
  }

  async collectChannels(scope) {
    const targets = [];
    const seen = new Set();
    const push = (id, label, kind) => {
      if (!validSnowflake(id) || seen.has(String(id))) return;
      seen.add(String(id));
      targets.push({ id: String(id), label, kind });
    };

    if (scope.type === 'channel') {
      if (validSnowflake(scope.channelId)) push(scope.channelId, 'Channel/DM ' + scope.channelId, 'custom');
      return targets;
    }

    if (scope.type === 'dm' || scope.type === 'all') {
      const r = await this.request('/users/@me/channels');
      if (r.captcha || r.rateLimited || r.status === 401) {
        const err = new Error(r.captcha ? 'CAPTCHA during DM list' : (r.rateLimited ? 'Rate limit during DM list' : 'Token unauthorized'));
        err.captcha = !!r.captcha;
        err.rateLimited = !!r.rateLimited;
        err.unauthorized = r.status === 401;
        throw err;
      }
      if (r.ok && Array.isArray(r.json)) {
        for (const ch of r.json) {
          if (ch.type !== 1 && ch.type !== 3) continue;
          const who = ch.type === 1
            ? (ch.recipients?.[0]?.username || ch.recipients?.[0]?.global_name || ch.id)
            : (ch.name || 'Group DM');
          push(ch.id, 'DM ' + safeText(who, 40), 'dm');
        }
      }
    }

    if (scope.type === 'all' || scope.type === 'guild') {
      const guilds = await this.getGuilds();
      for (const g of guilds) {
        if (scope.type === 'guild' && String(g.id) !== String(scope.guildId)) continue;
        if (!validSnowflake(g.id)) continue;
        const r = await this.request(`/guilds/${g.id}/channels`);
        if (r.captcha || r.rateLimited || r.status === 401) {
          const err = new Error(r.captcha ? 'CAPTCHA during guild channels' : (r.rateLimited ? 'Rate limit during guild channels' : 'Token unauthorized'));
          err.captcha = !!r.captcha;
          err.rateLimited = !!r.rateLimited;
          err.unauthorized = r.status === 401;
          throw err;
        }
        if (r.ok && Array.isArray(r.json)) {
          for (const ch of r.json) {
            if (![0, 5, 10, 11, 12].includes(ch.type)) continue;
            push(ch.id, `Server ${safeText(g.name, 30)} #${safeText(ch.name, 40)}`, 'guild');
          }
        }
        await sleep(300);
      }
    }
    return targets;
  }

  async scanChannelOwnMessages(channelId, meId, cutoffMs, maxPages) {
    if (!validSnowflake(channelId) || !validSnowflake(meId)) throw new Error('Invalid channel or user ID');
    const own = [];
    let before = null;
    let fetchedPages = 0;
    while (true) {
      const q = before ? `?limit=100&before=${encodeURIComponent(before)}` : '?limit=100';
      const r = await this.request(`/channels/${channelId}/messages` + q);
      if (r.captcha) return { aborted: true, captcha: true, own, error: r.error };
      if (r.rateLimited) return { aborted: true, rateLimited: true, own, error: r.error };
      if (r.status === 401) return { aborted: true, unauthorized: true, own, error: r.error };
      if (r.status === 403 || r.status === 404) return { own, skipped: true };
      if (!r.ok || !Array.isArray(r.json)) return { own, skipped: true, error: r.error };
      fetchedPages++;
      const arr = r.json;
      for (const m of arr) {
        if (m?.author && String(m.author.id) === String(meId)) {
          if (cutoffMs !== null) {
            const t = Date.parse(m.timestamp);
            if (!Number.isFinite(t) || t >= cutoffMs) continue;
          }
          own.push({ id: m.id, ts: safeText(m.timestamp, 30), preview: safeText(m.content || '[embed/attachment]', 60) });
        }
      }
      if (arr.length < 100 || !arr.length) break;
      before = arr[arr.length - 1].id;
      if (!validSnowflake(before)) break;
      if (maxPages > 0 && fetchedPages >= maxPages) break;
      await sleep(550);
    }
    return { own };
  }

  async deleteMessage(channelId, messageId) {
    if (!validSnowflake(channelId) || !validSnowflake(messageId)) return { ok: false, status: 400, error: 'Invalid ID' };
    return this.request(`/channels/${channelId}/messages/${messageId}`, 'DELETE');
  }
}

function maskId(id) { const s = String(id || ''); return s.length > 8 ? s.slice(0, 4) + '…' + s.slice(-4) : s; }

async function addAccountFlow(vault) {
  console.log(`\n${C.bold}${C.cyan}Add your own account token${C.reset}`);
  console.log(`${C.yellow}Note:${C.reset} This tool NEVER extracts tokens from Discord/browser files (that would be credential theft).`);
  console.log('Paste only a token for an account you own. Input is masked and stored AES-256-GCM encrypted.');
  console.log(`${C.yellow}Warning:${C.reset} Using user tokens in scripts (self-bots) violates Discord ToS and can get accounts banned.\n`);
  const token = (await ask('Token (hidden): ', true)).replace(/^"|"$/g, '').trim();
  if (token.length < 20 || token.length > 300 || /\s/.test(token)) { console.log(`${C.red}Invalid token format (length 20-300, no spaces).${C.reset}\n`); return; }
  console.log('Verifying token with Discord...');
  const client = new DiscordClient(token);
  const info = await client.fetchAccountSummary();
  if (!info.valid) {
    console.log(`${C.red}Verification failed:${C.reset} ${safeText(info.error, 160)}${info.captcha ? ' (CAPTCHA — not added)' : ''}\n`);
    return;
  }

  const existingIdx = vault.data.accounts.findIndex(a => a.id === info.id);
  const entry = {
    id: info.id,
    username: info.username,
    globalName: info.globalName,
    addedAt: new Date().toISOString(),
    label: '',
    token,
  };
  const label = await ask(`Nickname for this account (optional, Enter to use ${safeText(info.username, 40)}): `);
  entry.label = safeText(label, 40) || '';

  if (existingIdx >= 0) vault.data.accounts[existingIdx] = { ...vault.data.accounts[existingIdx], ...entry };
  else vault.data.accounts.push(entry);

  saveVault(vault);
  console.log(`${C.green}Saved & verified:${C.reset} @${safeText(info.username, 40)} (${info.id}) — ${existingIdx >= 0 ? 'updated token' : 'new account'}\n`);
}

async function removeAccountFlow(vault) {
  if (!vault.data.accounts.length) { console.log(`${C.yellow}No accounts in vault.${C.reset}\n`); return; }
  listLocalAccounts(vault);
  const raw = await ask('Number of account to remove from vault (0 = cancel): ');
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0 || n > vault.data.accounts.length) { console.log('Cancelled.\n'); return; }
  const removed = vault.data.accounts[n - 1];
  const confirm = await ask(`Remove @${safeText(removed.username)} from this local vault? (type YES): `);
  if (confirm !== 'YES') { console.log('Cancelled.\n'); return; }
  vault.data.accounts.splice(n - 1, 1);
  saveVault(vault);
  console.log(`${C.green}Removed from vault (Discord account itself is NOT touched).${C.reset}\n`);
}

function listLocalAccounts(vault) {
  if (!vault.data.accounts.length) { console.log(`${C.yellow}Vault is empty. Use option [2] to add accounts.${C.reset}`); return; }
  vault.data.accounts.forEach((a, i) => {
    const label = a.label ? ` (${safeText(a.label, 30)})` : '';
    console.log(`  ${C.cyan}[${i + 1}]${C.reset} @${safeText(a.username, 32)}${label}  ${C.gray}ID:${safeText(a.id, 25)}  Added:${safeText(a.addedAt, 10)}${C.reset}`);
  });
  console.log('');
}

async function dashboardFlow(vault) {
  if (!vault.data.accounts.length) { console.log(`\n${C.yellow}Vault is empty. Add an account first.${C.reset}\n`); return; }
  console.log(`\n${C.bold}Live Account Dashboard (queried from Discord)...${C.reset}`);
  const report = [];
  for (let i = 0; i < vault.data.accounts.length; i++) {
    const acc = vault.data.accounts[i];
    console.log(`${C.gray}Loading ${i + 1}/${vault.data.accounts.length}...${C.reset}`);
    const client = new DiscordClient(acc.token);
    const info = await client.fetchAccountSummary();
    if (info.captcha) {
      console.log(`${C.red}CAPTCHA encountered on @${safeText(acc.username)} — stopping dashboard queries safely.${C.reset}\n`);
      break;
    }
    if (info.valid) {
      const idx = vault.data.accounts.findIndex(a => a.id === acc.id);
      if (idx >= 0 && (acc.username !== info.username || acc.globalName !== info.globalName)) {
        vault.data.accounts[idx].username = info.username;
        vault.data.accounts[idx].globalName = info.globalName;
        saveVault(vault);
      }
      console.log(`
${C.bgblue} ACCOUNT #${i + 1}: @${safeText(info.username, 40)} ${info.globalName ? '(' + safeText(info.globalName, 40) + ')' : ''} ${C.reset} ${C.green}TOKEN ACTIVE${C.reset}
  ${C.cyan}User ID       :${C.reset} ${safeText(info.id, 25)}
  ${C.cyan}Tag / Display :${C.reset} @${safeText(info.username, 40)}${info.discriminator && info.discriminator !== '0' ? '#' + safeText(info.discriminator, 4) : ''}  /  ${safeText(info.globalName || '-', 40)}
  ${C.cyan}Created At    :${C.reset} ${info.createdAt}
  ${C.cyan}Avatar URL    :${C.reset} ${safeText(info.avatar, 180)}
  ${C.cyan}Servers / DMs :${C.reset} ${info.guildCount} server(s)   |   ${info.dmCount} DM channel(s)
  ${C.cyan}Security      :${C.reset} MFA: ${info.mfaEnabled ? 'ON' : 'off'} | Email verified: ${info.verifiedEmail ? 'yes' : 'no'} | Flags: ${info.flags}
  ${C.cyan}Vault Status  :${C.reset} Saved encrypted ${maskId(acc.id)} ${acc.label ? '| Label: ' + safeText(acc.label, 30) : ''}
`);
      report.push({ vaultIndex: i + 1, label: acc.label, tokenStatus: 'active', info: { ...info } });
    } else {
      console.log(`${C.bgblue} ACCOUNT #${i + 1}: @${safeText(acc.username)} (ID ${safeText(acc.id, 25)}) ${C.reset} ${C.red}TOKEN INVALID / EXPIRED (${info.status})${C.reset}`);
      console.log(`  ${C.gray}Saved name: @${safeText(acc.username)} | Created: ${snowflakeDate(acc.id)} | Error: ${safeText(info.error, 160)}${C.reset}\n`);
      report.push({ vaultIndex: i + 1, vaultId: acc.id, savedUsername: acc.username, tokenStatus: 'invalid', status: info.status });
    }
    await sleep(600);
  }
  const safeJson = JSON.stringify({ exportedAt: new Date().toISOString(), notice: 'Tokens intentionally excluded from this report.', accounts: report }, null, 2);
  atomicWriteSecure(REPORT_FILE, safeJson);
  console.log(`${C.green}Safe report (without tokens) saved to:${C.reset} ${REPORT_FILE}\n`);
}

async function changePasswordFlow(vault) {
  const cur = await ask('Current master password: ', true);
  try { decryptVaultData(fs.readFileSync(VAULT_FILE, 'utf8'), cur); } catch { console.log(`${C.red}Wrong current password.${C.reset}\n`); return; }
  const p1 = await ask('New master password (min 8 chars): ', true);
  if (p1.length < 8) { console.log(`${C.red}Too short.${C.reset}\n`); return; }
  const p2 = await ask('Confirm new master password: ', true);
  if (p1 !== p2) { console.log(`${C.red}Passwords do not match.${C.reset}\n`); return; }
  if (p1 === cur) { console.log(`${C.yellow}New password is identical to current.${C.reset}\n`); return; }
  const oldPw = vault.password;
  vault.password = p1;
  try {
    saveVault(vault);
  } catch (e) {
    vault.password = oldPw;
    throw e;
  }
  console.log(`${C.green}Master password changed and vault re-encrypted.${C.reset}\n`);
}

function parseAccountSelection(raw, count) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s || s === 'all' || s === 'a') return Array.from({ length: count }, (_, i) => i);
  const set = new Set();
  for (const part of s.split(/[\s,]+/)) {
    if (!part) continue;
    if (/^\d+-\d+$/.test(part)) {
      const [a, b] = part.split('-').map(Number);
      if (a >= 1 && b <= count && a <= b) for (let i = a; i <= b; i++) set.add(i - 1);
    } else if (/^\d+$/.test(part)) {
      const n = Number(part);
      if (n >= 1 && n <= count) set.add(n - 1);
    } else return null;
  }
  return [...set].sort((a, b) => a - b);
}

async function promptScope() {
  console.log(`\nWhere should messages be scanned/deleted from?`);
  console.log(`  [1] Direct Messages only (DMs + Group DMs)`);
  console.log(`  [2] One specific Server (Guild)`);
  console.log(`  [3] EVERYTHING (all servers + all DMs)`);
  console.log(`  [4] One specific Channel or DM ID`);
  const s = await ask('Choice [1-4] (default 1): ');
  let scope = { type: 'dm' };
  if (s === '2') {
    const gid = await ask('Server ID (numeric snowflake): ');
    if (!validSnowflake(gid)) { console.log(`${C.red}Invalid Server ID.${C.reset}\n`); return null; }
    scope = { type: 'guild', guildId: String(gid).trim() };
  } else if (s === '3') {
    const c = await ask(`${C.yellow}Include ALL servers AND all DMs? (type ALL):${C.reset} `);
    if (c !== 'ALL') { console.log('Cancelled.\n'); return null; }
    scope = { type: 'all' };
  } else if (s === '4') {
    const cid = await ask('Channel or DM ID (numeric snowflake): ');
    if (!validSnowflake(cid)) { console.log(`${C.red}Invalid Channel ID.${C.reset}\n`); return null; }
    scope = { type: 'channel', channelId: String(cid).trim() };
  }

  console.log(`\nDate filter (delete messages SENT MORE THAN X days ago):\n  [1] All dates (everything)\n  [2] Older than 7 days\n  [3] Older than 30 days\n  [4] Older than 90 days\n  [5] Custom (number of days)`);
  const d = await ask('Choice [1-5] (default 1): ');
  let days = null;
  if (d === '2') days = 7;
  else if (d === '3') days = 30;
  else if (d === '4') days = 90;
  else if (d === '5') {
    const n = Number(await ask('Days (positive integer): '));
    if (Number.isInteger(n) && n > 0 && n < 20000) days = n;
    else { console.log(`${C.red}Invalid days value.${C.reset}\n`); return null; }
  }
  const cutoffMs = days !== null ? Date.now() - days * 86400000 : null;

  const maxPagesRaw = await ask('Max message-history pages (100 msgs/page) per channel? 0 = unlimited (default 0): ');
  const maxPages = /^\d+$/.test(maxPagesRaw.trim()) ? Math.min(100000, Number(maxPagesRaw.trim())) : 0;
  return { scope, cutoffMs, days, maxPages };
}

async function runDeletionFlow(vault, mode) {
  if (!vault.data.accounts.length) { console.log(`\n${C.yellow}Vault is empty.${C.reset}\n`); return; }
  const isLive = mode === 'live';
  console.log(`\n${C.bold}${isLive ? C.red + 'DELETE MESSAGES (LIVE)' : C.cyan + 'DRY-RUN SCAN (nothing deleted)'}${C.reset}\n`);
  listLocalAccounts(vault);
  const selRaw = await ask('Accounts to include: "all" or numbers like 1,3 (Enter = all): ');
  const indices = parseAccountSelection(selRaw, vault.data.accounts.length);
  if (!indices || !indices.length) { console.log(`${C.red}Invalid selection.${C.reset}\n`); return; }

  const cfg = await promptScope();
  if (!cfg) return;

  const delayRaw = await ask(`Delay between deletions in ms (min 800, default 1300): `);
  const delayMs = Math.max(800, /^\d+$/.test(delayRaw.trim()) ? Math.min(60000, Number(delayRaw.trim())) : 1300);

  const clients = indices.map(i => ({ account: vault.data.accounts[i], client: new DiscordClient(vault.data.accounts[i].token), index: i }));

  console.log(`\n${C.cyan}Validating selected accounts...${C.reset}`);
  const active = [];
  let validationAbort = false;
  for (const item of clients) {
    const me = await item.client.fetchSelf();
    if (me.captcha) {
      console.log(`${C.red}CAPTCHA during account validation on @${safeText(item.account.username)} — halting safely.${C.reset}`);
      validationAbort = true;
      break;
    }
    if (!me.ok || !me.json?.id) {
      console.log(`  ${C.red}✗${C.reset} @${safeText(item.account.username)}: token invalid (${me.status}) — skipped`);
    } else {
      console.log(`  ${C.green}✓${C.reset} @${safeText(me.json.username)} (${safeText(me.json.id, 25)}) — ready`);
      active.push({ ...item, meId: String(me.json.id), username: String(me.json.username) });
    }
    await sleep(500);
  }
  if (!active.length || validationAbort) { console.log(`${C.red}No valid accounts to process (or stopped early).${C.reset}\n`); return; }

  console.log(`\n${C.bold}Scanning (preview of your own messages first)...${C.reset}`);
  const plan = [];
  let totalMessages = 0;
  let scanAborted = false;
  let scanAbortReason = '';

  outerScan:
  for (const item of active) {
    if (scanAborted) break;
    let channels = [];
    try {
      channels = await item.client.collectChannels(cfg.scope);
    } catch (err) {
      if (err.unauthorized) {
        console.log(`${C.red}Token for @${safeText(item.username)} is unauthorized — skipping this account.${C.reset}`);
        continue;
      }
      scanAborted = true;
      scanAbortReason = err.captcha ? 'CAPTCHA triggered during channel listing' : 'Rate limit / error during channel listing';
      console.log(`${C.red}STOP on @${safeText(item.username)}: ${scanAbortReason}${C.reset}`);
      break outerScan;
    }
    console.log(`\n[Account @${safeText(item.username)}] Found ${channels.length} candidate channel(s). Scanning own messages...`);
    const accPlan = { item, channels: [] };
    let count = 0;
    let tokenDead = false;
    for (let c = 0; c < channels.length; c++) {
      const ch = channels[c];
      const res = await item.client.scanChannelOwnMessages(ch.id, item.meId, cfg.cutoffMs, cfg.maxPages);
      if (res.captcha) {
        console.log(`\n${C.red}STOP: CAPTCHA triggered during scan on @${safeText(item.username)}. Halting everything safely.${C.reset}`);
        scanAborted = true;
        scanAbortReason = 'CAPTCHA during message scan';
        break outerScan;
      }
      if (res.rateLimited) {
        console.log(`\n${C.red}STOP: Persistent HTTP 429 rate limit on @${safeText(item.username)}. Halting safely to protect account.${C.reset}`);
        scanAborted = true;
        scanAbortReason = 'HTTP 429 rate limit during scan';
        break outerScan;
      }
      if (res.unauthorized) {
        console.log(`\n${C.yellow}Token for @${safeText(item.username)} became unauthorized — skipping remaining channels for this account.${C.reset}`);
        tokenDead = true;
        break;
      }
      if (res.own.length) {
        accPlan.channels.push({ channel: ch, messages: res.own });
        count += res.own.length;
        totalMessages += res.own.length;
      }
      if ((c + 1) % 5 === 0 || c === channels.length - 1) {
        process.stdout.write(`  ${C.gray}scanned ${c + 1}/${channels.length} channels — ${count} own message(s) found...${C.reset}          \r`);
      }
      await sleep(450);
    }
    process.stdout.write('\n');
    if (!tokenDead || count > 0) {
      plan.push(accPlan);
      console.log(`[Account @${safeText(item.username)}] Scan result: ${C.bold}${count}${C.reset} message(s) across ${accPlan.channels.length} channel(s).`);
      for (const cp of accPlan.channels.slice(0, 3)) {
        for (const m of cp.messages.slice(0, 2)) {
          console.log(`   ${C.gray}sample ${safeText(m.id, 25)} [${safeText(m.ts, 24)}] ${safeText(chName(cp.channel), 50)}: ${safeText(m.preview, 60)}${C.reset}`);
        }
      }
    }
  }

  console.log(`\n${C.bold}TOTAL MATCHED MESSAGES: ${totalMessages}${C.reset}`);
  if (isLive) console.log(`${C.yellow}Account scope: ${active.map(a => '@' + safeText(a.username)).join(', ')}${C.reset}`);

  if (!isLive || scanAborted) {
    console.log(scanAborted ? `${C.red}Scan stopped early (${scanAbortReason || 'safety stop'}). Nothing was deleted.${C.reset}` : `${C.green}Dry-run complete. Nothing was deleted.${C.reset}`);
    return;
  }
  if (!totalMessages) { console.log('No messages matched filters. Nothing to do.\n'); return; }

  console.log(`\n${C.red}${C.bold}WARNING: This will permanently delete ${totalMessages} message(s). This CANNOT be undone.${C.reset}`);
  const confirm = await ask(`Type exactly  DELETE ${totalMessages}  to proceed: `);
  if (confirm !== `DELETE ${totalMessages}`) { console.log('Confirmation mismatch — cancelled, nothing deleted.\n'); return; }

  let stopFlag = false;
  const stopKeyHandler = (str, key) => {
    if (key && key.ctrl && key.name === 'c') { stopFlag = true; return; }
    if (str && String(str).toLowerCase() === 'q') stopFlag = true;
  };
  if (isTTY) {
    readline.emitKeypressEvents(process.stdin);
    try { process.stdin.setRawMode(true); } catch {}
    process.stdin.on('keypress', stopKeyHandler);
    console.log(`${C.gray}(Press Q or Ctrl+C at any time to stop cleanly after current message)${C.reset}\n`);
  }

  let deletedTotal = 0, failedTotal = 0, captchaHit = false, rateLimitHit = false;
  try {
    outerDelete:
    for (const accPlan of plan) {
      if (stopFlag || captchaHit || rateLimitHit) break;
      const client = accPlan.item.client;
      let deletedForAcc = 0, failedForAcc = 0, consecFail = 0, tokenDead = false;
      for (const cp of accPlan.channels) {
        if (stopFlag || captchaHit || rateLimitHit || tokenDead) break;
        for (const m of cp.messages) {
          if (stopFlag || captchaHit || rateLimitHit || tokenDead) break;
          const r = await client.deleteMessage(cp.channel.id, m.id);
          if (r.captcha) {
            captchaHit = true;
            console.log(`\n${C.red}CAPTCHA triggered on @${safeText(accPlan.item.username)}! Stopping immediately (no bypass).${C.reset}`);
            break;
          }
          if (r.rateLimited) {
            rateLimitHit = true;
            console.log(`\n${C.red}Persistent HTTP 429 rate limit on @${safeText(accPlan.item.username)}! Stopping safely.${C.reset}`);
            break;
          }
          if (r.status === 401) {
            tokenDead = true;
            console.log(`\n${C.yellow}Token for @${safeText(accPlan.item.username)} became unauthorized — moving to next account.${C.reset}`);
            break;
          }
          if (r.status === 204 || r.status === 200 || r.status === 404) {
            deletedForAcc++; deletedTotal++; consecFail = 0;
          } else {
            failedForAcc++; failedTotal++; consecFail++;
          }
          if ((deletedForAcc + failedForAcc) % 5 === 0 || (deletedForAcc + failedForAcc) === totalMessages) {
            process.stdout.write(`[LIVE @${safeText(accPlan.item.username)}] deleted=${deletedForAcc} failed=${failedForAcc} (overall ${deletedTotal}/${totalMessages})          \r`);
          }
          if (consecFail >= 5) {
            console.log(`\n${C.red}ABORT SAFETY: 5 consecutive deletion errors on @${safeText(accPlan.item.username)}. Stopping to protect accounts.${C.reset}`);
            stopFlag = true;
            break;
          }
          await sleep(delayMs);
        }
      }
      process.stdout.write('\n');
      console.log(`${C.green}[Done account]${C.reset} @${safeText(accPlan.item.username)}: deleted=${deletedForAcc}, failed=${failedForAcc}`);
    }
  } finally {
    if (isTTY) {
      process.stdin.removeListener('keypress', stopKeyHandler);
      try { process.stdin.setRawMode(false); } catch {}
    }
  }

  console.log(`\n${C.bold}Summary:${C.reset} deleted=${C.green}${deletedTotal}${C.reset} failed=${failedTotal}${stopFlag ? ` ${C.yellow}(stopped by user/safety)${C.reset}` : ''}${captchaHit ? ` ${C.red}(stopped on CAPTCHA)${C.reset}` : ''}${rateLimitHit ? ` ${C.yellow}(stopped on HTTP 429 rate limit)${C.reset}` : ''}`);
  console.log(`${C.yellow}Using user tokens for automation carries Discord ban risk. Check your Discord client if Discord flags unusual activity.${C.reset}`);
}

function chName(ch) { return ch ? ch.label : ''; }

async function main() {
  if (process.argv.includes('--self-test')) {
    await runSelfTests();
    return;
  }
  console.clear();
  let vault;
  try { vault = await unlockVault(); } catch (e) {
    if (e instanceof EofError) { console.log(`${C.cyan}Input closed — vault locked.${C.reset}`); process.exit(0); }
    console.error(e.message); process.exit(1);
  }

  const lockAndExit = (msg) => {
    vault.data.accounts = [];
    vault.password = '';
    console.log(msg);
    process.exit(0);
  };

  try {
    while (true) {
      console.clear();
      banner();
      console.log(`  ${C.green}Vault unlocked${C.reset} | Saved accounts: ${C.bold}${vault.data.accounts.length}${C.reset} | Storage: ${C.gray}${VAULT_FILE}${C.reset}\n`);
      console.log(`  ${C.cyan}[1]${C.reset} Account Dashboard  (live info + all saved accounts + safe report)`);
      console.log(`  ${C.cyan}[2]${C.reset} Add account         (paste token manually - encrypted)`);
      console.log(`  ${C.cyan}[3]${C.reset} Remove account      (from local vault only)`);
      console.log(`  ${C.cyan}[4]${C.reset} Dry-Run Scan        (preview counts, never deletes)`);
      console.log(`  ${C.cyan}[5]${C.red} Delete Messages${C.reset}     (scan first + exact-count confirmation)`);
      console.log(`  ${C.cyan}[6]${C.reset} Change master password`);
      console.log(`  ${C.cyan}[0]${C.reset} Lock & Exit`);
      const choice = await ask(`\n  bati> `);
      switch (choice.trim()) {
        case '1': await dashboardFlow(vault); break;
        case '2': await addAccountFlow(vault); break;
        case '3': await removeAccountFlow(vault); break;
        case '4': await runDeletionFlow(vault, 'dry'); break;
        case '5': await runDeletionFlow(vault, 'live'); break;
        case '6': await changePasswordFlow(vault); break;
        case '0': lockAndExit(`${C.cyan}Locked. Bye from bati.${C.reset}`); break;
        default:
          if (choice.trim() !== '') console.log(`${C.yellow}Unknown option.${C.reset}`);
          await pauseScreen();
          continue;
      }
      await pauseScreen();
    }
  } catch (e) {
    if (e instanceof EofError) lockAndExit(`\n${C.cyan}Input closed — vault locked.${C.reset}`);
    throw e;
  }
}

async function runSelfTests() {
  let passed = 0;
  const ok = (cond, msg) => { if (!cond) throw new Error('Self-test failed: ' + msg); passed++; };
  const expectThrow = async (fn, msg) => {
    let threw = false;
    try { await fn(); } catch { threw = true; }
    ok(threw, msg);
  };

  const pw = 'correct-horse-battery-123';
  const sample = { accounts: [{ id: '123456789012345678', username: 'bati_test', token: 'tok_A_SECRETVALUE' }, { id: '223456789012345678', username: 'bati_test2', token: 'tok_B_SECRETVALUE' }] };
  const enc = encryptVaultData(sample, pw);
  ok(!enc.includes('tok_A_SECRETVALUE') && !enc.includes('tok_B_SECRETVALUE'), 'Plaintext token leaked in ciphertext');
  const dec = decryptVaultData(enc, pw);
  ok(JSON.stringify(dec) === JSON.stringify(sample), 'Vault roundtrip mismatch');
  await expectThrow(() => decryptVaultData(enc, 'wrong-password'), 'Wrong password was NOT rejected by GCM auth tag');

  const tampered = JSON.parse(enc);
  tampered.data = (tampered.data[0] === '0' ? '1' : '0') + tampered.data.slice(1);
  await expectThrow(() => decryptVaultData(JSON.stringify(tampered), pw), 'Tampered ciphertext was NOT rejected');
  const tamperedTag = JSON.parse(enc);
  tamperedTag.tag = '00'.repeat(16);
  await expectThrow(() => decryptVaultData(JSON.stringify(tamperedTag), pw), 'Tampered GCM tag was NOT rejected');

  const newPw = 'brand-new-master-456';
  const reenc = encryptVaultData(sample, newPw);
  await expectThrow(() => decryptVaultData(reenc, pw), 'Old password still unlocks re-encrypted vault');
  ok(JSON.stringify(decryptVaultData(reenc, newPw)) === JSON.stringify(sample), 'New password failed on re-encrypted vault');

  ok(snowflakeDate('175928847299117063') === '2016-04-30 11:18:25 UTC', 'Snowflake decode mismatch');
  const dirty = '\x1b]0;evil\x07\x1b[31mred\u001b[2Jhi\x9b31mX\u202eabc\r\n';
  const clean = stripControl(dirty);
  ok(!/\x1b/.test(clean) && !clean.includes('\u202e') && !clean.includes('\x9b') && !clean.includes('\r'), 'ANSI/C1/bidi control not stripped');
  ok(validSnowflake('123456789012345678') && !validSnowflake('../admin') && !validSnowflake('12') && !validSnowflake('12345678abc'), 'Snowflake validation bug');

  ok(validEndpoint('/users/@me'), 'Valid endpoint /users/@me rejected');
  ok(validEndpoint('/channels/123456789012345678/messages?limit=100&before=123456789012345678'), 'Valid messages endpoint rejected');
  ok(!validEndpoint('https://evil.com/users/@me') && !validEndpoint('//evil.com/x') && !validEndpoint('/../users/@me') && !validEndpoint('/channels/%2e%2e/admin') && !validEndpoint('/channels/1\\..\\x'), 'Unsafe endpoint not rejected');

  const client = new DiscordClient('dummy_token_value_1234567890');
  await expectThrow(() => client.request('/users/@me', 'POST'), 'POST method not blocked');
  await expectThrow(() => client.request('/users/@me', 'PUT'), 'PUT method not blocked');
  await expectThrow(() => client.request('https://evil.com/api/v10/users/@me', 'GET'), 'External URL not blocked');

  ok(redactSecrets('boom dummy_token_1234567890 boom', ['dummy_token_1234567890']).includes('dummy_token_1234567890') === false, 'Token redaction failed');
  ok(JSON.stringify(parseAccountSelection('1,3-4', 5)) === JSON.stringify([0, 2, 3]), 'Selection parser 1,3-4 bug');
  ok(JSON.stringify(parseAccountSelection('', 3)) === JSON.stringify([0, 1, 2]), 'Selection parser default all bug');
  ok(parseAccountSelection('abc', 5) === null, 'Selection parser invalid text not null');
  ok(parseAccountSelection('99', 3).length === 0, 'Out-of-range selection not empty');

  for (const line of dolphinArt()) {
    ok(!line.includes('undefined'), 'Art contains undefined color');
  }

  banner();
  console.log(`${C.green}${C.bold}SELF-TESTS PASSED${C.reset} ${C.gray}(${passed} checks)${C.reset}: AES-256-GCM roundtrip, wrong-password & tamper rejection, password rotation, zero plaintext leak, snowflake math, ANSI/C1/bidi sanitization, strict endpoint + GET/DELETE-only guards, secret redaction, selection parser, art integrity.`);
}

main().catch(err => {
  console.error(`\n${C.red}Fatal:${C.reset} ${safeText(err?.message || String(err), 200)}`);
  try { if (process.stdin.isTTY) process.stdin.setRawMode(false); } catch {}
  process.exit(1);
});
