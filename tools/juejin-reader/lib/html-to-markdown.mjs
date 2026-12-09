/**
 * 极简 HTML -> Markdown 转换器（零依赖）。
 * 只覆盖掘金小册正文常见的标签；优先使用接口返回的 markdown_show，
 * 这个转换器是旧小册或字段缺失时的兜底。
 */

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  hellip: '…', mdash: '—', ndash: '–', ldquo: '“', rdquo: '”',
  lsquo: '‘', rsquo: '’', middot: '·', copy: '©', reg: '®',
  times: '×', divide: '÷', laquo: '«', raquo: '»', deg: '°',
  plusmn: '±', sup2: '²', sup3: '³', frac12: '½', yen: '¥',
  euro: '€', bull: '•', dagger: '†', prime: '′', Prime: '″',
  ensp: ' ', emsp: ' ', thinsp: ' ', zwj: '', zwnj: '',
};

export function decodeEntities(text) {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g, (match, body) => {
    if (body[0] === '#') {
      const hex = body[1] === 'x' || body[1] === 'X';
      const code = Number.parseInt(hex ? body.slice(2) : body.slice(1), hex ? 16 : 10);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        try {
          return String.fromCodePoint(code);
        } catch {
          return match;
        }
      }
      return match;
    }
    return NAMED_ENTITIES[body] ?? NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

function parseAttributes(source) {
  const attrs = {};
  const re = /([:\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;
  while ((match = re.exec(source))) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[name] = decodeEntities(value);
  }
  return attrs;
}

/** 构建一棵极简 DOM 树。 */
export function parseHtml(html) {
  const root = { tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  const tokenRe =
    /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<!DOCTYPE[^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>|([^<]+)/g;

  let match;
  while ((match = tokenRe.exec(html))) {
    const [raw, closeTag, openTag, attrSource, selfClose, text] = match;
    if (raw.startsWith('<!--') || raw.startsWith('<!')) continue;

    if (closeTag) {
      const tag = closeTag.toLowerCase();
      for (let i = stack.length - 1; i > 0; i -= 1) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    if (openTag) {
      const tag = openTag.toLowerCase();
      const node = { tag, attrs: parseAttributes(attrSource || ''), children: [] };
      stack[stack.length - 1].children.push(node);
      if (!VOID_TAGS.has(tag) && !selfClose) stack.push(node);
      continue;
    }

    if (text) {
      stack[stack.length - 1].children.push({
        tag: '#text',
        text: decodeEntities(text),
        children: [],
      });
    }
  }

  return root;
}

function collapseInline(text) {
  return text.replace(/[ \t\r\n]+/g, ' ').trim();
}

function codeFence(text) {
  const longest = Math.max(
    0,
    ...(text.match(/`+/g) || []).map((item) => item.length),
  );
  return '`'.repeat(Math.max(3, longest + 1));
}

function inlineCode(text) {
  const longest = Math.max(
    0,
    ...(text.match(/`+/g) || []).map((item) => item.length),
  );
  const fence = '`'.repeat(longest + 1);
  const padding = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
  return `${fence}${padding}${text}${padding}${fence}`;
}

function textContent(node) {
  if (node.tag === '#text') return node.text;
  return (node.children || []).map(textContent).join('');
}

function isBlockTag(tag) {
  return (
    tag === 'p' || tag === 'div' || tag === 'section' || tag === 'article' ||
    tag === 'main' || tag === 'header' || tag === 'footer' || tag === 'aside' ||
    tag === 'figure' || tag === 'figcaption' || tag === 'pre' ||
    tag === 'ul' || tag === 'ol' || tag === 'li' ||
    tag === 'blockquote' || tag === 'table' || tag === 'hr' ||
    /^h[1-6]$/.test(tag)
  );
}

function renderChildren(node, ctx) {
  return (node.children || []).map((child) => renderNode(child, ctx)).join('');
}

function renderList(node, ordered, depth, ctx) {
  let output = '';
  let index = 1;
  for (const item of node.children) {
    if (item.tag !== 'li') continue;
    const inlineParts = [];
    const nestedLists = [];
    for (const child of item.children) {
      if (child.tag === 'ul' || child.tag === 'ol') nestedLists.push(child);
      else inlineParts.push(renderNode(child, { ...ctx, listDepth: depth + 1 }));
    }
    const marker = ordered ? `${index}. ` : '- ';
    const body = collapseInline(inlineParts.join(''));
    output += `${'  '.repeat(depth)}${marker}${body}\n`;
    for (const nested of nestedLists) {
      output += renderList(nested, nested.tag === 'ol', depth + 1, ctx);
    }
    index += 1;
  }
  return `${output}\n`;
}

function renderTable(node, ctx) {
  const rows = [];
  const collect = (current) => {
    for (const child of current.children) {
      if (child.tag === 'tr') rows.push(child);
      else if (child.children?.length) collect(child);
    }
  };
  collect(node);
  if (!rows.length) return '';

  const table = rows.map((row) => {
    const cells = row.children.filter((cell) => cell.tag === 'td' || cell.tag === 'th');
    return cells.map((cell) =>
      collapseInline(renderChildren(cell, ctx))
        .replace(/\|/g, '\\|')
        .replace(/\n/g, ' '),
    );
  });

  const columnCount = Math.max(...table.map((row) => row.length));
  const padded = table.map((row) => [
    ...row,
    ...Array.from({ length: columnCount - row.length }, () => ''),
  ]);
  const header = padded[0];
  const body = padded.slice(1);
  const lines = [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...body.map((row) => `| ${row.join(' | ')} |`),
  ];
  return `\n${lines.join('\n')}\n\n`;
}

function renderNode(node, ctx = {}) {
  if (!node || node.tag === '#text') {
    if (!node) return '';
    if (ctx.inPre) return node.text;
    return node.text.replace(/\s+/g, ' ');
  }

  const { tag } = node;
  const children = () => renderChildren(node, ctx);

  if (tag === 'br') return '  \n';
  if (tag === 'hr') return '\n---\n\n';
  if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
    const level = Number(tag[1]);
    return `\n${'#'.repeat(level)} ${collapseInline(children())}\n\n`;
  }
  if (tag === 'p') return `\n${children()}\n\n`;
  if (tag === 'strong' || tag === 'b') return `**${children()}**`;
  if (tag === 'em' || tag === 'i') return `*${children()}*`;
  if (tag === 'del' || tag === 's' || tag === 'strike') return `~~${children()}~~`;
  if (tag === 'code') {
    if (ctx.inPre) return textContent(node);
    return inlineCode(textContent(node));
  }
  if (tag === 'pre') {
    const raw = textContent(node).replace(/\r\n?/g, '\n').replace(/\n+$/, '');
    const codeNode = findFirst(node, 'code');
    const className = codeNode?.attrs?.class || '';
    const language = /language-([\w-]+)/.exec(className)?.[1] || '';
    const fence = codeFence(raw);
    return `\n${fence}${language}\n${raw}\n${fence}\n\n`;
  }
  if (tag === 'blockquote') {
    const inner = children().trim();
    if (!inner) return '';
    return `\n${inner.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n')}\n\n`;
  }
  if (tag === 'ul' || tag === 'ol') {
    return `\n${renderList(node, tag === 'ol', ctx.listDepth || 0, ctx)}`;
  }
  if (tag === 'li') {
    return `${children()}\n`;
  }
  if (tag === 'table') return renderTable(node, ctx);
  if (tag === 'img') {
    const src = node.attrs.src || '';
    const alt = node.attrs.alt || '';
    if (!src) return '';
    return `![${alt}](${src.startsWith('//') ? `https:${src}` : src})`;
  }
  if (tag === 'a') {
    const href = node.attrs.href || '';
    const label = collapseInline(children()) || href;
    if (!href || href.startsWith('javascript:')) return label;
    return `[${label}](${href.startsWith('//') ? `https:${href}` : href})`;
  }
  if (tag === 'figure' || tag === 'figcaption') return `\n${children()}\n\n`;
  if (tag === 'div' || tag === 'section' || tag === 'article') {
    const blockChildren = node.children.some((child) => isBlockTag(child.tag));
    if (blockChildren) return `\n${children()}\n`;
    return children();
  }
  if (tag === 'script' || tag === 'style' || tag === 'noscript') return '';
  return children();
}

function findFirst(node, tag) {
  for (const child of node.children || []) {
    if (child.tag === tag) return child;
    const found = findFirst(child, tag);
    if (found) return found;
  }
  return null;
}

export function htmlToMarkdown(html) {
  if (!html || !html.trim()) return '';
  const tree = parseHtml(html);
  let markdown = renderChildren(tree, {});
  markdown = markdown
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    // 只压缩行内连续空格，保留行首缩进（嵌套列表依赖它）
    .replace(/([^\n \t])[ \t]{2,}/g, '$1 ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\s+|\s+$/g, '');
  return markdown ? `${markdown}\n` : '';
}

export default htmlToMarkdown;
