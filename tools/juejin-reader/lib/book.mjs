import {
  emptyContentError,
  getBooklet,
  getSection,
  hasSectionContent,
  sectionToMarkdown,
} from './api.mjs';
import { bookUrl, sectionUrl } from './config.mjs';
import {
  isCatalogFresh,
  isSectionFresh,
  loadBookMeta,
  loadSection,
  saveBookMeta,
  saveSection,
} from './cache.mjs';

export function buildCatalog(bookletId, data) {
  const booklet = data.booklet;
  const base = booklet.base_info;
  const introduction = data.introduction
    ? {
        id: data.introduction.section_id,
        title: data.introduction.title || '介绍',
        free: Boolean(data.introduction.is_free),
        readTime: data.introduction.read_time ?? null,
        isIntroduction: true,
      }
    : null;

  const sections = (data.sections || []).map((section, index) => ({
    index: index + 1,
    id: section.section_id,
    title: section.title,
    free: Boolean(section.is_free),
    status: section.status ?? null,
    readTime: section.read_time ?? null,
    isIntroduction: false,
  }));

  return {
    bookletId,
    title: base.title,
    author: booklet.user_info?.user_name || '',
    summary: base.summary || '',
    sectionCount: base.section_count ?? sections.length,
    isBuy: Boolean(booklet.is_buy),
    status: base.status ?? null,
    price: base.price ?? null,
    fetchedAt: Date.now(),
    sourceUrl: bookUrl(bookletId),
    introduction,
    sections,
  };
}

export async function getCatalog(bookletId, { refresh = false, offline = false } = {}) {
  const cached = loadBookMeta(bookletId);
  if (!refresh && cached && isCatalogFresh(cached)) {
    return { catalog: cached, fromCache: true, warning: null };
  }

  if (offline) {
    if (cached) return { catalog: cached, fromCache: true, warning: null };
    throw new Error(`离线模式下没有找到 ${bookletId} 的目录缓存，请先联网执行 catalog。`);
  }

  try {
    const data = await getBooklet(bookletId);
    const catalog = buildCatalog(bookletId, data);
    saveBookMeta(bookletId, catalog);
    return { catalog, fromCache: false, warning: null };
  } catch (error) {
    if (cached && Array.isArray(cached.sections) && cached.sections.length) {
      return {
        catalog: cached,
        fromCache: true,
        warning: `在线刷新失败，已回退到 ${new Date(cached.fetchedAt).toLocaleString('zh-CN')} 的缓存：${
          error.message
        }`,
      };
    }
    throw error;
  }
}

export function resolveSection(catalog, selector) {
  const raw = String(selector ?? '').trim().replace(/^#/, '');
  if (!raw) throw new Error('缺少章节编号或 section_id。');

  if (raw === 'intro' || raw === '0') {
    if (!catalog.introduction) throw new Error('这本小册没有目录中的“介绍”章节。');
    return catalog.introduction;
  }

  // section_id 本身也是纯数字，先按 id 精确匹配，再按序号解析
  if (catalog.introduction?.id === raw) return catalog.introduction;
  const exact = catalog.sections.find((item) => item.id === raw);
  if (exact) return exact;

  if (/^\d+$/.test(raw)) {
    const index = Number(raw);
    const section = catalog.sections.find((item) => item.index === index);
    if (!section) {
      throw new Error(
        `章节编号 ${index} 不存在，本小册共 ${catalog.sections.length} 节（可用 catalog 查看目录）。`,
      );
    }
    return section;
  }

  const matched = catalog.sections.find((item) => item.id === raw);
  if (!matched) {
    return { index: null, id: raw, title: '（目录中没有该章节，按 section_id 直接读取）', free: false };
  }
  return matched;
}

export async function readSection(
  bookletId,
  selector,
  { refresh = false, offline = false } = {},
) {
  const { catalog, fromCache: catalogFromCache, warning } = await getCatalog(bookletId, {
    refresh: false, // 读正文时目录尽量用缓存，除非用户显式刷新
    offline,
  });

  const target = resolveSection(catalog, selector);

  const cached = loadSection(bookletId, target.id);
  if (cached && (offline || (!refresh && isSectionFresh(cached.meta)))) {
    return {
      catalog,
      catalogFromCache,
      warning,
      section: target,
      markdown: cached.markdown,
      meta: cached.meta,
      fromCache: true,
      field: 'cache',
    };
  }

  if (offline) {
    throw new Error(`离线模式下章节 ${target.id} 没有缓存。`);
  }

  const section = await getSection(target.id);
  if (!hasSectionContent(section)) throw emptyContentError(section);

  const { markdown, field } = sectionToMarkdown(section);
  if (!markdown.trim()) throw emptyContentError(section);

  const meta = saveSection(bookletId, target.id, {
    title: section.title || target.title,
    markdown,
    section,
    sourceUrl: sectionUrl(bookletId, target.id),
  });

  return {
    catalog,
    catalogFromCache,
    warning,
    section: {
      ...target,
      title: section.title || target.title,
      free: Boolean(section.is_free),
      readTime: section.read_time ?? target.readTime,
    },
    markdown,
    meta,
    fromCache: false,
    field,
  };
}
