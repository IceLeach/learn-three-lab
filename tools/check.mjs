#!/usr/bin/env node
/**
 * 项目体检：路由/页面一致性、依赖版本、项目记忆是否齐全、文档缓存概况。
 *   node tools/check.mjs
 *   node tools/check.mjs --typecheck   # 额外跑 tsc --noEmit
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const problems = [];

function ok(label, detail = '') {
  console.log(`✓ ${label}${detail ? `  ${detail}` : ''}`);
}
function bad(label, detail = '') {
  problems.push(`${label}${detail ? `：${detail}` : ''}`);
  console.log(`✗ ${label}${detail ? `  ${detail}` : ''}`);
}
function info(label, detail = '') {
  console.log(`· ${label}${detail ? `  ${detail}` : ''}`);
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// 1. 版本
const pkg = readJson(path.join(ROOT, 'package.json'));
const installed = (name) => {
  try {
    return readJson(path.join(ROOT, 'node_modules', name, 'package.json')).version;
  } catch {
    return null;
  }
};
console.log(`Node ${process.version}（package.json 要求 ${pkg.engines?.node || '未声明'}）`);
if (Number(process.versions.node.split('.')[0]) < 20) {
  bad('Node 版本过低', '建议 >= 20，项目声明 >= 24');
}
for (const name of ['three', 'umi', 'react', 'antd', 'typescript']) {
  const version = installed(name);
  if (version) info(name, version);
  else bad(`依赖未安装：${name}`, '执行 npm install / yarn');
}

// 2. 路由与页面
const routesFile = path.join(ROOT, 'config', 'routes.ts');
const routesSource = fs.readFileSync(routesFile, 'utf8');
const routeComponents = [...routesSource.matchAll(/component:\s*'\.\/([^']+)'/g)].map(
  (match) => match[1],
);
for (const component of routeComponents) {
  const file = path.join(ROOT, 'src', 'pages', component, 'index.tsx');
  if (fs.existsSync(file)) ok('路由存在', `/… -> ${component}`);
  else bad('路由指向的页面不存在', `./${component}`);
}

const pagesDir = path.join(ROOT, 'src', 'pages');
const pages = fs
  .readdirSync(pagesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
for (const page of pages) {
  if (page === 'Guide') continue;
  if (!routeComponents.includes(page)) bad('页面没有注册路由', page);
}
info('页面数量', String(pages.length));

// 3. 项目记忆
const memoryFiles = [
  'memory/README.md',
  'memory/PROJECT.md',
  'memory/LEARNING-PLAN.md',
  'memory/PROGRESS.md',
  'memory/DECISIONS.md',
  'memory/QUESTIONS.md',
];
for (const file of memoryFiles) {
  if (fs.existsSync(path.join(ROOT, file))) ok('记忆文件', file);
  else bad('缺少记忆文件', file);
}

// 4. 文档缓存
const cacheRoot = path.join(ROOT, 'memory', 'cache', 'juejin');
if (fs.existsSync(cacheRoot)) {
  const books = fs.readdirSync(cacheRoot, { withFileTypes: true }).filter((e) => e.isDirectory());
  let sections = 0;
  for (const book of books) {
    const indexFile = path.join(cacheRoot, book.name, 'index.json');
    if (fs.existsSync(indexFile)) {
      sections += Object.keys(readJson(indexFile).sections || {}).length;
    }
  }
  info('文档缓存', `${books.length} 本 / ${sections} 节`);
} else {
  info('文档缓存', '尚无缓存');
}

// 5. 认证文件是否被误提交
const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
if (!gitignore.includes('memory/.auth')) {
  bad('.gitignore 未忽略 memory/.auth', 'Cookie 可能被提交');
} else {
  ok('.gitignore 已忽略 Cookie');
}

// 6. 可选类型检查
if (args.has('--typecheck')) {
  const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
  if (!fs.existsSync(tsc)) {
    bad('找不到本地 typescript', '先安装依赖');
  } else {
    console.log('\n运行 tsc --noEmit …');
    const result = spawnSync(process.execPath, [tsc, '--noEmit'], {
      cwd: ROOT,
      stdio: 'inherit',
    });
    if (result.status === 0) ok('TypeScript 类型检查通过');
    else bad('TypeScript 类型检查失败', `exit ${result.status}`);
  }
}

console.log('');
if (problems.length) {
  console.log(`共 ${problems.length} 个问题：`);
  for (const problem of problems) console.log(`  - ${problem}`);
  process.exitCode = 1;
} else {
  console.log('全部检查通过。');
}
