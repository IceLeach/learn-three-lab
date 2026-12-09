import fs from 'node:fs';
import { AUTH_DIR, AUTH_FILE } from './config.mjs';

const SESSION_KEYS = ['sessionid', 'sessionid_ss', 'sid_tt', 'uid_tt'];

/** 把浏览器里复制的一整行 Cookie 规整成 `a=1; b=2` 形式。 */
export function normalizeCookie(raw) {
  if (!raw) return '';
  let cookie = String(raw).trim();
  cookie = cookie.replace(/^cookie\s*:\s*/i, '');
  cookie = cookie.replace(/\r?\n/g, ' ');
  const pairs = cookie
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const index = item.indexOf('=');
      if (index <= 0) return item;
      return `${item.slice(0, index).trim()}=${item.slice(index + 1).trim()}`;
    });
  // 去重，后出现的覆盖先出现的
  const merged = new Map();
  for (const pair of pairs) {
    const index = pair.indexOf('=');
    merged.set(index > 0 ? pair.slice(0, index) : pair, pair);
  }
  return [...merged.values()].join('; ');
}

/** 读取 Cookie：环境变量优先，其次 memory/.auth/juejin.cookie。 */
export function readCookie() {
  if (process.env.JUEJIN_COOKIE && process.env.JUEJIN_COOKIE.trim()) {
    return normalizeCookie(process.env.JUEJIN_COOKIE);
  }
  try {
    return normalizeCookie(fs.readFileSync(AUTH_FILE, 'utf8'));
  } catch {
    return '';
  }
}

export function saveCookie(raw) {
  const cookie = normalizeCookie(raw);
  if (!cookie) throw new Error('Cookie 为空，未写入。');
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  fs.writeFileSync(AUTH_FILE, `${cookie}\n`, { encoding: 'utf8', mode: 0o600 });
  return cookie;
}

export function cookieKeys(cookie = readCookie()) {
  return cookie
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => item.split('=')[0]);
}

export function hasSessionCookie(cookie = readCookie()) {
  const keys = cookieKeys(cookie);
  return SESSION_KEYS.some((key) => keys.includes(key));
}

/** 只暴露 Cookie 名称和少量字符，避免把凭据打印到终端或日志。 */
export function maskCookie(cookie = readCookie()) {
  if (!cookie) return '（未配置）';
  return cookie
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const index = item.indexOf('=');
      if (index <= 0) return item;
      const key = item.slice(0, index);
      const value = item.slice(index + 1);
      const masked =
        value.length <= 8
          ? '****'
          : `${value.slice(0, 3)}…${value.slice(-3)}`;
      return `${key}=${masked}`;
    })
    .join('; ');
}

export function buildHeaders() {
  const cookie = readCookie();
  const headers = {
    accept: 'application/json, text/plain, */*',
    'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
    'content-type': 'application/json;charset=UTF-8',
    origin: 'https://juejin.cn',
    referer: 'https://juejin.cn/',
    'user-agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  };
  if (cookie) headers.cookie = cookie;
  return headers;
}
