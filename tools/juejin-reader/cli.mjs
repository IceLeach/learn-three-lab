#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

import {
  DEFAULT_BOOK_ID,
  EXPORT_DIR,
  REQUEST_GAP_MS,
  ROOT,
} from './lib/config.mjs';
import {
  cookieKeys,
  hasSessionCookie,
  maskCookie,
  readCookie,
  saveCookie,
} from './lib/auth.mjs';
import { getBooklet, JuejinError } from './lib/api.mjs';
import {
  formatBytes,
  formatTime,
  cacheStats,
  clearCache,
  loadBookMeta,
  loadIndex,
  loadSection,
  pruneCache,
  sectionPath,
} from './lib/cache.mjs';
import { getCatalog, readSection } from './lib/book.mjs';

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (text) =>
  useColor ? `\u001b[${code}m${text}\u001b[0m` : String(text);
const bold = paint('1');
const dim = paint('2');
const green = paint('32');
const yellow = paint('33');
const red = paint('31');
const cyan = paint('36');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function warn(message) {
  process.stderr.write(`${yellow('⚠')} ${message}\n`);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (item === '--') {
      args._.push(...argv.slice(index + 1));
      break;
    }
    if (!item.startsWith('--')) {
      args._.push(item);
      continue;
    }
    const body = item.slice(2);
    const equalIndex = body.indexOf('=');
    if (equalIndex >= 0) {
      args[body.slice(0, equalIndex)] = body.slice(equalIndex + 1);
      continue;
    }
    const next = argv[index + 1];
    if (next !== undefined && !next.startsWith('--')) {
      args[body] = next;
      index += 1;
    } else {
      args[body] = true;
    }
  }
  return args;
}

function toNumber(value, fallback) {
  if (value === undefined || value === true) return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function printBookHeader(catalog, meta = {}) {
  const parts = [];
  parts.push(bold(catalog.title || '（未命名小册）'));
  parts.push(dim(`#${catalog.bookletId}`));
  console.log(parts.join('  '));
  if (catalog.author) console.log(dim(`作者：${catalog.author}`));
  if (catalog.sectionCount) console.log(dim(`章节：${catalog.sectionCount}`));
  if (catalog.summary) console.log(dim(`简介：${catalog.summary}`));
  console.log(
    dim(
      `抓取：${formatTime(catalog.fetchedAt)} · 目录来源：${
        meta.fromCache ? '缓存' : '网络'
      }${catalog.isBuy ? ' · 账号已购' : ''}`,
    ),
  );
}

async function commandLogin(args) {
  let cookie = '';
  if (typeof args.cookie === 'string') {
    cookie = args.cookie;
  } else if (typeof args.file === 'string') {
    cookie = fs.readFileSync(path.resolve(ROOT, args.file), 'utf8');
  } else if (args.stdin || !process.stdin.isTTY) {
    cookie = fs.readFileSync(0, 'utf8');
  } else {
    console.log('从浏览器开发者工具 → Network → 任意 juejin.cn 请求 → Request Headers 复制整行 Cookie。');
    console.log(dim('提示：至少需要 sessionid / sessionid_ss。输入内容不会回显到日志。'));
    const rl = readline.createInterface({ input, output });
    try {
      cookie = await rl.question('Cookie> ');
    } finally {
      rl.close();
    }
  }

  if (!cookie.trim()) throw new Error('没有收到 Cookie。');
  const saved = saveCookie(cookie);
  console.log(`${green('✓')} Cookie 已保存到 ${dim('memory/.auth/juejin.cookie')}`);
  console.log(dim(`字段：${cookieKeys(saved).join(', ')}`));
  if (!hasSessionCookie(saved)) {
    warn('没有发现 sessionid / sessionid_ss / sid_tt 字段，可能无法读取已购内容。');
  }

  if (args['no-verify']) return;

  try {
    const data = await getBooklet(String(args.book || DEFAULT_BOOK_ID));
    const base = data.booklet.base_info;
    console.log(`${green('✓')} 验证成功：${base.title}（${base.booklet_id}）`);
    console.log(
      `  账号权限：${data.booklet.is_buy ? green('已购买/可读') : yellow('未购买或仅能读免费章节')}`,
    );
  } catch (error) {
    warn(`Cookie 已保存，但验证请求失败：${error.message}`);
    if (error instanceof JuejinError && error.hint) console.log(dim(error.hint));
  }
}

async function commandStatus(args) {
  const cookie = readCookie();
  console.log(bold('文档读取工具状态'));
  console.log(`  Cookie：${cookie ? green('已配置') : yellow('未配置')}  ${dim(maskCookie(cookie))}`);
  console.log(`  默认小册：${DEFAULT_BOOK_ID}`);
  console.log(`  缓存目录：${dim(path.join('memory', 'cache', 'juejin'))}`);

  const cached = loadBookMeta(DEFAULT_BOOK_ID);
  if (cached) {
    console.log(`  已缓存目录：${cached.title}（${cached.sections.length} 节，${formatTime(cached.fetchedAt)}）`);
  } else {
    console.log('  已缓存目录：无');
  }

  const stats = cacheStats();
  console.log(
    `  缓存统计：${stats.books} 本 / ${stats.sections} 节 / ${formatBytes(stats.bytes)}`,
  );

  if (!args.ping) {
    console.log(dim('\n加 --ping 可实际请求一次接口，验证登录态和小册可用性。'));
    return;
  }

  try {
    const data = await getBooklet(String(args.book || DEFAULT_BOOK_ID));
    const base = data.booklet.base_info;
    console.log(`\n${green('✓')} 接口可用：${base.title}`);
    console.log(
      `  账号权限：${data.booklet.is_buy ? green('已购买/可读') : yellow('未购买/未登录')}  ·  状态：${base.status}`,
    );
  } catch (error) {
    console.log(`\n${red('✗')} 接口验证失败：${error.message}`);
    if (error instanceof JuejinError && error.hint) console.log(dim(error.hint));
    process.exitCode = 1;
  }
}

async function commandCatalog(args) {
  const bookId = String(args.book || DEFAULT_BOOK_ID);
  const { catalog, fromCache, warning } = await getCatalog(bookId, {
    refresh: Boolean(args.refresh),
    offline: Boolean(args.offline),
  });
  if (warning) warn(warning);

  if (args.json) {
    const index = loadIndex(bookId);
    console.log(
      JSON.stringify(
        {
          ...catalog,
          fromCache,
          cachedSections: Object.keys(index.sections || {}),
        },
        null,
        2,
      ),
    );
    return;
  }

  printBookHeader(catalog, { fromCache });
  const index = loadIndex(bookId);
  const cachedIds = new Set(Object.keys(index.sections || {}));
  const mark = (id) => (cachedIds.has(id) ? green('✓') : dim('·'));

  if (catalog.introduction) {
    console.log(`${mark(catalog.introduction.id)} ${cyan('[intro]')} ${catalog.introduction.title}`);
  }
  if (!catalog.sections.length) {
    console.log(yellow('\n目录为空。通常是未登录/未购买，或小册已下架。'));
    console.log(dim('执行 npm run docs -- login 配置已购账号的 Cookie 后重试。'));
    return;
  }
  for (const section of catalog.sections) {
    const free = section.free ? green('免费') : dim('付费');
    console.log(
      `${mark(section.id)} ${String(section.index).padStart(3, ' ')}. ${section.title}  ${free}`,
    );
  }
  console.log(
    dim(`\n共 ${catalog.sections.length} 节，已缓存 ${cachedIds.size} 节。✓=已缓存`),
  );
}

async function commandRead(args) {
  const selector = args._[0];
  if (!selector) throw new Error('用法：read <章节序号|section_id|intro>');
  const bookId = String(args.book || DEFAULT_BOOK_ID);

  const result = await readSection(bookId, selector, {
    refresh: Boolean(args.refresh),
    offline: Boolean(args.offline),
  });
  if (result.warning) warn(result.warning);

  if (args.json) {
    console.log(
      JSON.stringify(
        {
          bookletId: bookId,
          bookTitle: result.catalog.title,
          section: result.section,
          fromCache: result.fromCache,
          cachedAt: result.meta?.fetchedAt ?? null,
          sourceUrl: result.meta?.sourceUrl ?? null,
          markdown: result.markdown,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (args.raw) {
    process.stdout.write(result.markdown);
    return;
  }

  const title =
    result.section.index != null
      ? `[${String(result.section.index).padStart(3, '0')}] ${result.section.title}`
      : result.section.title;
  console.log(`\n${bold(title)}`);
  console.log(
    dim(
      `《${result.catalog.title}》 · ${
        result.fromCache ? '缓存' : '网络'
      } · ${formatTime(result.meta?.fetchedAt)} · ${result.meta?.bytes ?? '?'} B`,
    ),
  );
  if (result.meta?.sourceUrl) console.log(dim(result.meta.sourceUrl));
  console.log('');
  process.stdout.write(result.markdown);
  console.log('');
}

async function commandPull(args) {
  const bookId = String(args.book || DEFAULT_BOOK_ID);
  const delay = toNumber(args.delay, REQUEST_GAP_MS);
  const limit = toNumber(args.limit, undefined);
  const force = Boolean(args.force);
  const freeOnly = Boolean(args['free-only']);

  const { catalog, fromCache } = await getCatalog(bookId, {
    refresh: Boolean(args.refresh),
    offline: Boolean(args.offline),
  });
  if (fromCache) console.log(dim('目录来自缓存。'));

  const targets = [];
  if (catalog.introduction && !freeOnly) targets.push(catalog.introduction);
  for (const section of catalog.sections) {
    if (freeOnly && !section.free) continue;
    targets.push(section);
  }
  if (!targets.length) {
    throw new Error('没有可抓取的章节：目录为空（可能是未登录/未购买/小册下架）。');
  }

  const selected = limit ? targets.slice(0, limit) : targets;
  console.log(
    bold(`准备抓取《${catalog.title}》 ${selected.length} 节`),
    dim(`（间隔 ${delay}ms${force ? '，强制刷新' : ''}）`),
  );

  let ok = 0;
  let cached = 0;
  let denied = 0;
  let failed = 0;
  let consecutiveFailures = 0;

  for (const [offset, target] of selected.entries()) {
    const label = `${String(offset + 1).padStart(3, ' ')}/${selected.length}`;
    if (!force) {
      const existing = loadSection(bookId, target.id);
      if (existing) {
        cached += 1;
        console.log(`${dim(label)} ${dim('跳过（已缓存）')} ${target.title}`);
        continue;
      }
    }

    try {
      const result = await readSection(bookId, target.id, { refresh: true });
      ok += 1;
      consecutiveFailures = 0;
      console.log(
        `${green('✓')} ${label} ${target.title} ${dim(`${result.meta.bytes} B`)}`,
      );
    } catch (error) {
      if (error.code === 'EMPTY_CONTENT' || /正文为空/.test(error.message)) {
        denied += 1;
        consecutiveFailures += 1;
        console.log(`${yellow('权限')} ${label} ${target.title}`);
        if (error.hint) console.log(dim(error.hint.split('\n')[0]));
      } else {
        failed += 1;
        consecutiveFailures += 1;
        console.log(`${red('✗')} ${label} ${target.title}：${error.message}`);
      }
      if (consecutiveFailures >= 3) {
        warn('连续 3 节失败，停止抓取以避免频繁请求。请先排查登录/权限/网络。');
        break;
      }
    }

    if (offset < selected.length - 1) await sleep(delay);
  }

  console.log(
    `\n完成：${green(`新增 ${ok}`)} · 跳过 ${cached} · 无权限 ${denied} · 失败 ${failed}`,
  );
  if (denied > 0) {
    console.log(dim('无权限章节通常需要：登录 + 已购买 + Cookie 有效。'));
  }
}

function collectCachedSections(bookId, catalog) {
  const result = [];
  if (catalog.introduction) {
    const cached = loadSection(bookId, catalog.introduction.id);
    if (cached) result.push({ ...catalog.introduction, ...cached, index: 0 });
  }
  for (const section of catalog.sections) {
    const cached = loadSection(bookId, section.id);
    if (cached) result.push({ ...section, ...cached });
  }
  return result;
}

async function commandExport(args) {
  const bookId = String(args.book || DEFAULT_BOOK_ID);
  const { catalog } = await getCatalog(bookId, { offline: Boolean(args.offline) });
  const cached = collectCachedSections(bookId, catalog);
  if (!cached.length) throw new Error('没有可导出的缓存章节，先执行 pull 或 read。');

  const lines = [];
  lines.push(`# ${catalog.title}`);
  lines.push('');
  lines.push(`- 作者：${catalog.author || '未知'}`);
  lines.push(`- 来源：${catalog.sourceUrl}`);
  lines.push(`- 导出时间：${new Date().toLocaleString('zh-CN')}`);
  lines.push(`- 缓存章节：${cached.length} / ${catalog.sections.length + (catalog.introduction ? 1 : 0)}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  for (const section of cached) {
    const label = section.index === 0 ? '介绍' : `${section.index}. ${section.title}`;
    lines.push(`## ${label}`);
    lines.push('');
    lines.push(section.markdown.trim());
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  const outPath = args.out
    ? path.resolve(ROOT, String(args.out))
    : path.join(EXPORT_DIR, `${bookId}.md`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${lines.join('\n').trim()}\n`, 'utf8');

  console.log(`${green('✓')} 已导出 ${cached.length} 节到 ${outPath}`);
  console.log(dim(`相对路径：${path.relative(ROOT, outPath)}`));
}

async function commandSearch(args) {
  const query = String(args._[0] || '').trim();
  if (!query) throw new Error('用法：search <关键词>');
  const bookId = String(args.book || DEFAULT_BOOK_ID);
  const { catalog } = await getCatalog(bookId, { offline: Boolean(args.offline) });
  const limit = toNumber(args.limit, 20);
  const needle = query.toLowerCase();

  const titleHits = catalog.sections.filter((section) =>
    section.title.toLowerCase().includes(needle),
  );

  const contentHits = [];
  const index = loadIndex(bookId);
  for (const [sectionId, item] of Object.entries(index.sections || {})) {
    if (contentHits.length >= limit) break;
    const file = sectionPath(bookId, sectionId);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const lower = text.toLowerCase();
    const at = lower.indexOf(needle);
    if (at < 0) continue;
    const lineStart = lower.lastIndexOf('\n', at) + 1;
    const lineEnd = lower.indexOf('\n', at);
    const snippet = text
      .slice(lineStart, lineEnd < 0 ? undefined : lineEnd)
      .trim()
      .slice(0, 160);
    contentHits.push({
      sectionId,
      title: item.title,
      snippet,
    });
  }

  if (args.json) {
    console.log(JSON.stringify({ query, titleHits, contentHits }, null, 2));
    return;
  }

  console.log(bold(`搜索“${query}”`));
  if (titleHits.length) {
    console.log('\n标题命中：');
    for (const section of titleHits) {
      console.log(`  ${String(section.index).padStart(3, ' ')}. ${section.title}`);
    }
  }
  if (contentHits.length) {
    console.log('\n正文命中（仅搜索已缓存章节）：');
    for (const hit of contentHits) {
      console.log(`  ${hit.title}`);
      console.log(dim(`    ${hit.snippet}`));
    }
  }
  if (!titleHits.length && !contentHits.length) {
    console.log(dim('没有命中。正文只能搜索已经缓存过的章节。'));
  }
}

async function commandCache(args) {
  const action = args._[0] || 'stats';
  if (action === 'stats') {
    const stats = cacheStats();
    console.log(bold('缓存统计'));
    console.log(`  ${stats.books} 本 / ${stats.sections} 节 / ${formatBytes(stats.bytes)}`);
    for (const book of stats.booksDetail) {
      console.log(
        `  - ${book.title} ${dim(`#${book.bookId}`)} · ${book.sections} 节 · ${formatBytes(
          book.bytes,
        )} · ${formatTime(book.fetchedAt)}`,
      );
    }
    return;
  }

  if (action === 'prune') {
    const dryRun = !args.yes;
    const removed = pruneCache({ dryRun });
    if (!removed.length) {
      console.log('没有过期章节。');
      return;
    }
    console.log(`${dryRun ? '将删除' : '已删除'} ${removed.length} 个过期章节：`);
    for (const item of removed) {
      console.log(`  - ${item.title} ${dim(`#${item.sectionId} · ${formatTime(item.fetchedAt)}`)}`);
    }
    if (dryRun) console.log(dim('\n确认无误后加 --yes 执行删除。'));
    return;
  }

  if (action === 'clear') {
    if (!args.yes) {
      console.log('这会删除缓存。确认后执行：cache clear --yes [--book <id>]');
      return;
    }
    clearCache({ bookId: args.book ? String(args.book) : undefined });
    console.log(`${green('✓')} 缓存已清除。`);
    return;
  }

  throw new Error(`未知 cache 子命令：${action}`);
}

function printHelp() {
  console.log(`${bold('掘金小册读取工具')} ${dim('（带本地缓存，优先读缓存）')}

用法：
  node tools/juejin-reader/cli.mjs <command> [options]
  npm run docs -- <command> [options]

命令：
  login                 保存登录 Cookie（交互输入，或 --cookie / --file / --stdin）
  status [--ping]       查看登录态、默认小册和缓存统计
  catalog               查看目录（--refresh / --offline / --json）
  read <序号|id|intro>  阅读一节（--refresh / --offline / --json / --raw）
  pull                  批量抓取并缓存（--delay 1000 --limit 10 --force --free-only）
  search <关键词>       搜索目录和已缓存正文
  export                把已缓存章节合并为一个 Markdown（--out <path>）
  cache stats|prune|clear  管理缓存（prune/clear 需加 --yes）
  help                  显示本帮助

通用选项：
  --book <booklet_id>   指定小册，默认 ${DEFAULT_BOOK_ID}
  --refresh             忽略缓存，强制联网
  --offline             只用缓存，不联网

示例：
  npm run docs -- login
  npm run docs -- catalog
  npm run docs -- read 1
  npm run docs -- pull --limit 5 --delay 1200
  npm run docs -- export`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._.shift() || 'help';

  switch (command) {
    case 'login':
      await commandLogin(args);
      break;
    case 'status':
      await commandStatus(args);
      break;
    case 'catalog':
      await commandCatalog(args);
      break;
    case 'read':
      await commandRead(args);
      break;
    case 'pull':
      await commandPull(args);
      break;
    case 'export':
      await commandExport(args);
      break;
    case 'search':
      await commandSearch(args);
      break;
    case 'cache':
      await commandCache(args);
      break;
    case 'help':
    case '--help':
    case '-h':
      printHelp();
      break;
    default:
      throw new Error(`未知命令：${command}（执行 help 查看用法）`);
  }
}

main().catch((error) => {
  console.error(`${red('✗')} ${error.message}`);
  if (error instanceof JuejinError && error.hint) {
    console.error(dim(error.hint));
  }
  if (process.env.DEBUG) console.error(error);
  process.exitCode = 1;
});
