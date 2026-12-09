# 技术决策记录（ADR）

> 一条决策一个编号；写清背景、决定、后果。后续改变时新增编号，不覆盖历史。

## D001 每个知识点用独立 Umi 路由页面

- 日期：2026-12-09
- 状态：已采纳
- 背景：需要同时维护多个 Three.js demo，便于反复打开、对比和分享；项目已有 `config/routes.ts` 与 Guide 导航。
- 决定：一个知识点一个 `src/pages/<Name>/index.tsx`，在 `config/routes.ts` 注册，在 Guide 加链接。
- 后果：页面间互不影响，适合学习；公共逻辑若重复再抽 hook/组件，不提前抽象。新增页面必须改路由，已用脚手架降低遗漏。

## D002 用 `ThreePage` 作为画布容器

- 日期：2026-12-09（沿用现有实现）
- 状态：已采纳
- 背景：`body`/`#root` 被全局样式限制为 100vh，demo 需要铺满可用区域。
- 决定：页面把 `ref` 传给 `ThreePage`，由页面自己 append canvas；`ThreePage` 只负责尺寸和背景。
- 后果：容器与渲染逻辑解耦；页面必须自己处理 resize 和清理，脚手架已内置。

## D003 小册读取走掘金 JSON API，而非抓 HTML

- 日期：2026-12-09
- 状态：已采纳
- 背景：小册正文在 SSR HTML 中是懒加载的，直接抓页面拿不到正文；接口返回 `markdown_show`，比 HTML 更干净。
- 决定：调用 `POST /booklet_api/v1/booklet/get`（目录）与 `POST /booklet_api/v1/section/get`（正文），优先用 `markdown_show`，兜底 `markdown_content` 和 HTML 转 Markdown。
- 后果：正文质量高、字段稳定；但接口属于非公开 API，可能变更。工具把接口访问收敛在 `lib/api.mjs`，便于单点修改。

## D004 文档缓存：目录 12h、正文 30 天、显式刷新优先

- 日期：2026-12-09
- 状态：部分被 D012 取代（正文改为永久缓存）
- 背景：用户要求避免频繁访问；小册正文基本稳定，但会有勘误更新。
- 决定：
  - 正文缓存 `memory/cache/juejin/<bookletId>/sections/<sectionId>.md` + `.meta.json`，默认 30 天；
  - 目录缓存 `book.json`，默认 12 小时；
  - 默认命中缓存不发请求；`--refresh` 强制联网；`--offline` 只用缓存；
  - `pull` 默认节流 800ms，连续 3 节失败即停止；
  - 付费空正文不写缓存，避免把“无权限”固化成“已读”。
- 后果：正常学习几乎不产生网络请求；缓存失效可手动刷新。缓存目录被 git 忽略，避免版权与体积问题。

## D005 Cookie 存 `memory/.auth/juejin.cookie`，不进入代码/日志

- 日期：2026-12-09
- 状态：已采纳
- 背景：已购内容需要登录态，Cookie 等价于凭据。
- 决定：Cookie 由 `login` 命令写入单独文件（权限 600），也支持 `JUEJIN_COOKIE` 环境变量；终端只显示掩码；`.gitignore` 忽略整个 `memory/.auth/`。
- 后果：仓库不会泄露凭据；换机器需要重新登录；工具不主动读取浏览器 Cookie，必须用户显式提供。

## D006 项目记忆集中在 `memory/`

- 日期：2026-12-09
- 状态：已采纳（用户要求）
- 背景：多轮 AI 协作需要稳定上下文，散落在 README/注释里会丢失。
- 决定：`PROJECT`（事实）/`LEARNING-PLAN`（路线）/`PROGRESS`（进度）/`DECISIONS`（决策）/`QUESTIONS`（待确认）/`notes`（章节笔记）分层；根目录 `AGENTS.md` 指向这里。
- 后果：新会话先读记忆即可恢复；需要持续维护，否则会过期。`PROGRESS.md` 是唯一进度事实源。

## D007 工具零运行时依赖（Node 内置模块）

- 日期：2026-12-09
- 状态：已采纳
- 背景：项目依赖已经较重；读取/脚手架/体检属于低频工具，不值得引入 commander、turndown、dotenv 等。
- 决定：只用 `node:fs`、`node:path`、`node:crypto`、全局 `fetch`、`node:child_process`；HTML→Markdown 自写极简转换器。
- 后果：无需安装即可运行，Node 版本要求低；转换器只覆盖常见标签，复杂排版可能丢失，可用 `--json` 拿原文再处理。

## D008 用脚手架生成 demo，而不是手写路由

- 日期：2026-12-09
- 状态：已采纳
- 背景：手写新页面容易漏路由、漏导航、漏 cleanup。
- 决定：`tools/new-demo.mjs` 生成页面、注册路由、加导航；模板内置 ResizeObserver、DPR、Clock、完整 dispose。
- 后果：基线一致；模板不是教学答案，学习者仍需理解每一行。脚手架只做字符串插入，若 `routes.ts`/`Guide` 结构大改需要同步维护。

## D009 暂不引入 React Three Fiber

- 日期：2026-12-09
- 状态：已采纳
- 背景：学习目标是理解 three.js 本身；R3F 会隐藏渲染循环和对象生命周期。
- 决定：当前用“React 只做宿主”的方式，three 对象在 `useEffect` 中命令式创建。
- 后果：更贴近 three 原生 API，便于迁移；React 状态与 three 对象同步需要手写。综合项目阶段再评估是否引入 R3F 作为对比。

## D010 验证以 `typecheck` + 手动页面为准，不默认跑完整 build

- 日期：2026-12-09
- 状态：已采纳
- 背景：Umi build 较慢，学习阶段频繁构建收益低；类型错误和运行时错误才是主要风险。
- 决定：每章至少 `npm run typecheck`；涉及路由/依赖/构建配置时再 `npm run build`；页面必须实际打开验证交互与 resize。
- 后果：反馈快；类型通过不代表运行正确，仍需浏览器验收。

## D011 开启 `esbuildMinifyIIFE` 规避 Umi 构建 helper 冲突

- 日期：2026-12-09
- 状态：已采纳
- 背景：首次 `npm run build` 在 esbuild helper 检查阶段 fatal（多个 async chunk 出现同名 helper：`kn`、`S`、`l`），Webpack 本身已编译成功；这是 Umi 4.7 + esbuild 压缩的已知冲突。
- 决定：在 `config/config.ts` 增加 `esbuildMinifyIIFE: true`，将 helper 收敛到 IIFE。
- 后果：构建通过（2026-12-09 验证）；产物略增。若升级 Umi 后该选项被移除或冲突消失，可再评估是否关闭。

## D012 小册正文缓存改为永久有效

- 日期：2026-12-09
- 状态：已采纳
- 背景：确认小册**已完结、不会再更新**，正文没有 TTL 意义；30 天过期只会造成重复请求。
- 决定：`SECTION_TTL_MS` 默认 `Infinity`；正文命中缓存后永不自动过期；`--refresh` 仍可手动重抓。保留环境变量 `JUEJIN_SECTION_TTL_DAYS` 作为极端情况下的过期开关。
- 后果：正常学习零重复请求；`cache prune` 默认不删除任何正文。目录仍保留 12 小时 TTL，因为章节列表可能用于校验。
