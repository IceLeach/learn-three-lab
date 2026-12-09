import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CACHE_ROOT, CATALOG_TTL_MS, SECTION_TTL_MS } from './config.mjs';

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  ensureDir(path.dirname(file));
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, file);
}

export function bookDir(bookId) {
  return path.join(CACHE_ROOT, String(bookId));
}

export function bookMetaPath(bookId) {
  return path.join(bookDir(bookId), 'book.json');
}

export function sectionPath(bookId, sectionId) {
  return path.join(bookDir(bookId), 'sections', `${sectionId}.md`);
}

export function sectionMetaPath(bookId, sectionId) {
  return path.join(bookDir(bookId), 'sections', `${sectionId}.meta.json`);
}

export function loadBookMeta(bookId) {
  return readJson(bookMetaPath(bookId));
}

export function saveBookMeta(bookId, meta) {
  writeJson(bookMetaPath(bookId), meta);
}

export function isCatalogFresh(meta, maxAge = CATALOG_TTL_MS) {
  if (!meta?.fetchedAt) return false;
  return Date.now() - meta.fetchedAt < maxAge;
}

export function isSectionFresh(meta, maxAge = SECTION_TTL_MS) {
  if (!meta?.fetchedAt) return false;
  return Date.now() - meta.fetchedAt < maxAge;
}

export function loadSection(bookId, sectionId) {
  const file = sectionPath(bookId, sectionId);
  const metaFile = sectionMetaPath(bookId, sectionId);
  if (!fs.existsSync(file) || !fs.existsSync(metaFile)) return null;
  const meta = readJson(metaFile);
  if (!meta) return null;
  const markdown = fs.readFileSync(file, 'utf8');
  if (!markdown.trim()) return null;
  return { markdown, meta, file };
}

export function saveSection(bookId, sectionId, { title, markdown, section, sourceUrl }) {
  const file = sectionPath(bookId, sectionId);
  const metaFile = sectionMetaPath(bookId, sectionId);
  ensureDir(path.dirname(file));
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, markdown, 'utf8');
  fs.renameSync(tmp, file);

  const meta = {
    sectionId,
    bookletId: bookId,
    title,
    sourceUrl,
    fetchedAt: Date.now(),
    bytes: Buffer.byteLength(markdown, 'utf8'),
    hash: crypto.createHash('sha256').update(markdown).digest('hex').slice(0, 16),
    isFree: Boolean(section?.is_free),
    readTime: section?.read_time ?? null,
    readCount: section?.read_count ?? null,
    mtime: section?.mtime ?? null,
  };
  writeJson(metaFile, meta);
  upsertIndex(bookId, sectionId, meta);
  return meta;
}

function indexFilePath(bookId) {
  return path.join(bookDir(bookId), 'index.json');
}

export function loadIndex(bookId) {
  return readJson(indexFilePath(bookId), { sections: {} });
}

function upsertIndex(bookId, sectionId, meta) {
  const index = loadIndex(bookId);
  index.sections[sectionId] = {
    title: meta.title,
    fetchedAt: meta.fetchedAt,
    bytes: meta.bytes,
    hash: meta.hash,
    isFree: meta.isFree,
  };
  index.updatedAt = Date.now();
  writeJson(indexFilePath(bookId), index);
}

export function cacheStats() {
  const stats = { books: 0, sections: 0, bytes: 0, booksDetail: [] };
  if (!fs.existsSync(CACHE_ROOT)) return stats;

  for (const entry of fs.readdirSync(CACHE_ROOT, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;
    const dir = path.join(CACHE_ROOT, entry.name);
    const meta = loadBookMeta(entry.name);
    const index = loadIndex(entry.name);
    const sections = Object.entries(index.sections || {});
    const bytes = sections.reduce((sum, [, item]) => sum + (item.bytes || 0), 0);
    stats.books += 1;
    stats.sections += sections.length;
    stats.bytes += bytes;
    stats.booksDetail.push({
      bookId: entry.name,
      title: meta?.title || '（尚未抓取目录）',
      sections: sections.length,
      bytes,
      fetchedAt: meta?.fetchedAt || null,
    });
  }
  return stats;
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function formatTime(timestamp) {
  if (!timestamp) return '未知';
  const date = new Date(timestamp);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function pruneCache({ maxAge = SECTION_TTL_MS, dryRun = false } = {}) {
  const removed = [];
  if (!fs.existsSync(CACHE_ROOT)) return removed;

  for (const entry of fs.readdirSync(CACHE_ROOT, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;
    const bookId = entry.name;
    const sectionDir = path.join(bookDir(bookId), 'sections');
    if (!fs.existsSync(sectionDir)) continue;

    const index = loadIndex(bookId);
    let indexChanged = false;

    for (const file of fs.readdirSync(sectionDir)) {
      if (!file.endsWith('.meta.json')) continue;
      const metaFile = path.join(sectionDir, file);
      const meta = readJson(metaFile);
      if (!meta?.fetchedAt) continue;
      if (Date.now() - meta.fetchedAt <= maxAge) continue;
      const mdFile = path.join(sectionDir, file.replace(/\.meta\.json$/, '.md'));
      removed.push({ bookId, sectionId: meta.sectionId, title: meta.title, fetchedAt: meta.fetchedAt });
      if (!dryRun) {
        fs.rmSync(metaFile, { force: true });
        fs.rmSync(mdFile, { force: true });
        if (index.sections?.[meta.sectionId]) {
          delete index.sections[meta.sectionId];
          indexChanged = true;
        }
      }
    }

    if (!dryRun && indexChanged) {
      index.updatedAt = Date.now();
      writeJson(indexFilePath(bookId), index);
    }
  }
  return removed;
}

export function clearCache({ bookId } = {}) {
  if (bookId) {
    fs.rmSync(bookDir(bookId), { recursive: true, force: true });
    return;
  }
  fs.rmSync(CACHE_ROOT, { recursive: true, force: true });
}
