import { API_BASE, bookUrl } from './config.mjs';
import { buildHeaders } from './auth.mjs';
import { htmlToMarkdown } from './html-to-markdown.mjs';

const RETRY_COUNT = 2;

export class JuejinError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'JuejinError';
    this.code = options.code ?? null;
    this.status = options.status ?? null;
    this.hint = options.hint ?? '';
    this.retryable = options.retryable ?? false;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function mapApiError(code, message) {
  const hints = {
    8009:
      '该小册在掘金已下架（8009）。如果账号购买过，配置登录 Cookie 后仍可能读取；否则需要更换学习资料。',
    403: '没有访问权限，通常是未登录或未购买。',
    401: '登录状态已失效，请重新导出 Cookie。',
    2: '请求参数不正确，请把完整报错反馈给工具维护者。',
  };
  return new JuejinError(`掘金接口返回错误 ${code}：${message}`, {
    code,
    hint: hints[code] || '',
    retryable: false,
  });
}

async function request(path, body, options = {}) {
  const url = `${API_BASE}${path}`;
  let lastError = null;

  for (let attempt = 0; attempt <= RETRY_COUNT; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20_000),
      });
      const text = await response.text();

      let payload;
      try {
        payload = JSON.parse(text);
      } catch {
        throw new JuejinError(
          `接口返回的不是 JSON（HTTP ${response.status}）`,
          {
            status: response.status,
            hint: text.slice(0, 160).replace(/\s+/g, ' '),
            retryable: response.status >= 500,
          },
        );
      }

      if (!response.ok) {
        throw new JuejinError(`掘金接口 HTTP ${response.status}`, {
          status: response.status,
          retryable: response.status >= 500,
        });
      }

      if (payload.err_no !== 0) {
        throw mapApiError(payload.err_no, payload.err_msg || '未知错误');
      }

      return payload.data;
    } catch (error) {
      lastError = error;
      const isRetryable =
        error instanceof JuejinError
          ? error.retryable
          : true; // fetch 网络错误、超时
      if (!isRetryable || attempt === RETRY_COUNT) break;
      await sleep(600 * 2 ** attempt);
    }
  }

  if (lastError instanceof JuejinError) throw lastError;
  throw new JuejinError(
    `请求掘金接口失败：${lastError?.message || '未知网络错误'}`,
    {
      hint: '检查网络/代理；掘金接口在部分网络环境下可能不可达。',
      retryable: true,
    },
  );
}

export async function getBooklet(bookletId) {
  const data = await request('/booklet_api/v1/booklet/get', {
    booklet_id: bookletId,
  });
  if (!data?.booklet) {
    throw new JuejinError('接口没有返回小册信息', {
      hint: '可能已下架或需要登录。',
    });
  }
  return data;
}

export async function getSection(sectionId) {
  const data = await request('/booklet_api/v1/section/get', {
    section_id: sectionId,
  });
  if (!data?.section) {
    throw new JuejinError(`没有找到章节 ${sectionId}`, {
      hint: '章节可能已删除，或当前账号没有阅读权限。',
    });
  }
  return data.section;
}

/** 小册接口把正文放在 markdown_show / markdown_content，旧数据才需要 HTML 转换。 */
export function sectionToMarkdown(section) {
  const markdownShow = section.markdown_show?.trim();
  if (markdownShow) return { markdown: `${markdownShow}\n`, field: 'markdown_show' };

  const markdownContent = section.markdown_content?.trim();
  if (markdownContent) {
    return { markdown: `${markdownContent}\n`, field: 'markdown_content' };
  }

  const fromHtml = htmlToMarkdown(section.content || '');
  if (fromHtml) return { markdown: fromHtml, field: 'content(html)' };

  return { markdown: '', field: 'none' };
}

export function hasSectionContent(section) {
  return Boolean(
    section.markdown_show?.trim() ||
      section.markdown_content?.trim() ||
      /<[a-z][\s\S]*>/i.test(section.content || ''),
  );
}

export function emptyContentError(section) {
  return new JuejinError(
    `章节《${section.title || section.section_id}》正文为空，当前没有阅读权限`,
    {
      code: 'EMPTY_CONTENT',
      hint: [
        '1) 确认已购买/借阅该小册；',
        '2) 用已登录的浏览器导出 Cookie 并执行 npm run docs -- login；',
        '3) 若小册已下架，登录账号仍可能保留阅读权限，需要 Cookie 验证。',
      ].join('\n'),
    },
  );
}

export function bookletStatusHint(data) {
  const base = data?.booklet?.base_info;
  if (!base) return '';
  const lines = [];
  lines.push(`小册：${base.title}（${base.booklet_id}）`);
  lines.push(`状态：${base.status === 1 ? '正常' : `非公开（status=${base.status}）`}`);
  if (data.booklet.is_buy) lines.push('当前账号：已购买/可读');
  else lines.push('当前账号：未购买或未登录（付费章节正文会为空）');
  lines.push(`链接：${bookUrl(base.booklet_id)}`);
  return lines.join('\n');
}
