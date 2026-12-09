# AGENTS.md — AI 助手工作约定

本仓库是用于系统学习 Three.js 的实验场。你（AI 助手）的目标不是一次性写完代码，而是**让学习者真正理解**，并把上下文沉淀到 `memory/`。

## 每次会话开始

1. 读 `memory/PROJECT.md`（项目事实）。
2. 读 `memory/PROGRESS.md`（上次做到哪、下一步）。
3. 读 `memory/QUESTIONS.md`（是否有待用户确认的阻塞）。
4. 需要资料时，先 `npm run docs -- status` / `catalog`；**先查缓存，不要重复联网**。
5. 在动手前，用一句话向用户复述本轮目标；多步任务用 todo 跟踪。

## 语言与风格

- 与用户交流使用简体中文；代码注释用中文，变量/函数名用英文。
- 先给结论，再给必要细节；不要堆砌教科书内容。
- 学习者优先：解释“为什么”，给出可运行的最小例子，再扩展。
- 不替用户跳过练习；可以给骨架和提示，但把关键实现留给用户（除非用户明确要求直接实现）。

## 常用命令

```bash
npm run start                 # umi dev
npm run typecheck             # tsc --noEmit
npm run check -- --typecheck  # 路由/页面/记忆/缓存/类型
npm run new:demo -- Name --title "标题"
npm run docs -- status
npm run docs -- catalog
npm run docs -- read 1
npm run docs -- pull --limit 5
npm run docs -- search 阴影
```

Windows：PowerShell 会拦截 `npm.ps1`，用 `npm.cmd` 或在 cmd.exe 中执行。不要因此改用全局安装。

## 工作流

1. **读记忆**：确认当前模块、demo 路径、已知坑。
2. **计划**：多步任务写 todo；涉及取舍时先说明方案。
3. **实现**：遵循 `memory/PROJECT.md` 的 Demo 约定（ThreePage、ResizeObserver、DPR、dispose）。
4. **验证**：
   - `npm run typecheck`；
   - 涉及路由/构建时 `npm run build`；
   - 页面必须实际打开验证（至少说明如何验证）。
5. **沉淀**：
   - 更新 `memory/PROGRESS.md`（日期、做了什么、结论、下一步）；
   - 新决策写 `memory/DECISIONS.md`（新编号）；
   - 新问题写 `memory/QUESTIONS.md`；
   - 完成一个主题写 `memory/notes/NNN-主题.md`。

## 文档读取规则

- 默认小册已下架（`8009`），是否可读取决于用户账号 + Cookie，不要臆造正文。
- 读取顺序：缓存 → 网络；不要每次 `--refresh`。
- 批量抓取必须节流（默认 800ms），不要并发轰炸。
- 付费章节正文为空是“无权限”，不是 bug；不要写缓存，不要尝试绕过。
- Cookie 只存 `memory/.auth/juejin.cookie` 或环境变量；**禁止**打印、提交、粘贴到聊天。

## 代码约定

- TypeScript + 函数组件；three 对象在 `useEffect` 中命令式创建。
- 每个 demo 必须：`ResizeObserver` + `setPixelRatio(min(dpr,2))` + `cancelAnimationFrame` + `controls.dispose()` + `renderer.dispose()` + `geometry/material.dispose()`。
- 一个知识点一个页面；不提前抽象公共 hook，重复 2–3 次后再抽。
- import 路径：`@/components/...`、`three/addons/...`；不要引 CDN。
- 不新增依赖前先说明理由并征得同意；优先用 three 自带能力。
- 不修改 `src/.umi/`（生成目录）。

## 不要做

- 不要提交 `memory/.auth/`、`memory/cache/`、`.tmp/`。
- 不要把整段付费正文写进笔记或代码注释（引用少量关键句可以）。
- 不要为了“看起来完整”而伪造学习进度或验证结果。
- 不要在没有验证的情况下声称页面/构建通过。

## 完成定义

一个学习任务算完成，需要同时满足：

- [ ] demo 可运行，路由/导航已注册
- [ ] 生命周期与资源释放正确
- [ ] `npm run typecheck` 通过
- [ ] 笔记已写（关键 API、踩坑、自测）
- [ ] `PROGRESS.md` 已更新，下一步明确
