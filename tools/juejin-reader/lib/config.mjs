import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** 仓库根目录（tools/juejin-reader/lib -> ../../..） */
export const ROOT = path.resolve(HERE, '..', '..', '..');
export const MEMORY_DIR = path.join(ROOT, 'memory');
export const CACHE_ROOT = path.join(MEMORY_DIR, 'cache', 'juejin');
export const EXPORT_DIR = path.join(CACHE_ROOT, '_exports');
export const AUTH_DIR = path.join(MEMORY_DIR, '.auth');
export const AUTH_FILE = path.join(AUTH_DIR, 'juejin.cookie');

/** README 中指定的《Three.js 通关秘籍》 */
export const DEFAULT_BOOK_ID = process.env.JUEJIN_BOOK_ID || '7481132169944498226';

export const API_BASE = 'https://api.juejin.cn';
export const bookUrl = (bookId) => `https://juejin.cn/book/${bookId}`;
export const sectionUrl = (bookId, sectionId) =>
  `https://juejin.cn/book/${bookId}/section/${sectionId}`;

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

/** 正文缓存有效期：小册已完结、不再更新，默认永久有效。
 *  如需强制过期，可设置 JUEJIN_SECTION_TTL_DAYS（例如 30）。 */
const SECTION_TTL_DAYS = process.env.JUEJIN_SECTION_TTL_DAYS;
export const SECTION_TTL_MS = SECTION_TTL_DAYS
  ? Number(SECTION_TTL_DAYS) * DAY
  : Number.POSITIVE_INFINITY;
/** 目录缓存有效期，默认 12 小时。 */
export const CATALOG_TTL_MS =
  Number(process.env.JUEJIN_CATALOG_TTL_HOURS || 12) * HOUR;

/** 连续网络请求之间的最小间隔，避免触发风控。 */
export const REQUEST_GAP_MS = Number(process.env.JUEJIN_REQUEST_GAP_MS || 800);
