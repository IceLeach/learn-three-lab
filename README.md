# AI 协助学习 Three.js

尝试一种 AI 参与的学习方式。

学习路径参考神光大佬的 [Three.js 通关秘籍](https://juejin.cn/book/7481132169944498226)。

> 该小册匿名访问返回 `8009 该课程已下架`；但**已购账号 + 登录 Cookie 已验证可正常读取，共 300 节**。目录快照见 [memory/BOOK-CATALOG.md](./memory/BOOK-CATALOG.md)。

## 使用方式

**安装依赖**

```bash
$ yarn
```

**启动项目**

```bash
$ yarn start
```

**打包部署**

```bash
$ yarn build
```

> Windows PowerShell 若提示无法加载 `yarn.ps1`/`npm.ps1`（执行策略限制），改用 `yarn.cmd` / `npm.cmd`，或在 cmd.exe 中执行。

## 项目结构

```
config/             Umi 配置与路由
src/pages/          每个知识点一个 Three.js demo
src/components/     ThreePage 画布容器等
tools/              学习辅助工具（小册读取、demo 脚手架、项目体检）
memory/             AI 长期记忆：项目事实、学习路线、进度、决策、笔记
AGENTS.md           AI 助手工作约定
```

新增 demo 推荐用脚手架，自动注册路由和导航：

```bash
npm run new:demo -- ShadowDemo --title "光照与阴影"
```

## 项目记忆

多轮学习靠 `memory/` 恢复上下文，而不是靠聊天记录：

| 文件                                                 | 内容                            |
| ---------------------------------------------------- | ------------------------------- |
| [memory/PROJECT.md](./memory/PROJECT.md)             | 技术栈、目录、Demo 约定、常见坑 |
| [memory/LEARNING-PLAN.md](./memory/LEARNING-PLAN.md) | 系统学习路线与验收标准          |
| [memory/PROGRESS.md](./memory/PROGRESS.md)           | 当前进度、会话日志、下一步      |
| [memory/DECISIONS.md](./memory/DECISIONS.md)         | 关键技术决策                    |
| [memory/QUESTIONS.md](./memory/QUESTIONS.md)         | 待确认问题                      |
| [memory/notes/](./memory/notes/)                     | 章节/主题学习笔记               |

## 小册读取工具（登录 + 缓存）

小册需要登录才能读，且不宜频繁请求，因此提供带本地缓存的读取工具：

```bash
npm run docs -- login      # 粘贴已登录浏览器里的 Cookie（仅存本地，git 忽略）
npm run docs -- status     # 查看登录态与缓存
npm run docs -- catalog    # 目录（默认《Three.js 通关秘籍》）
npm run docs -- read 1     # 读第 1 节，优先缓存
npm run docs -- pull --limit 10   # 批量缓存，默认 800ms 间隔
npm run docs -- search 阴影       # 搜目录 + 已缓存正文
npm run docs -- export            # 合并已缓存章节
```

缓存位置 `memory/cache/juejin/`（git 忽略）：正文**永久缓存**（小册已完结），目录 12 小时；`--refresh` 强制联网，`--offline` 只用缓存。详细说明见 [tools/juejin-reader/README.md](./tools/juejin-reader/README.md)。

## 检查

```bash
npm run typecheck             # TypeScript
npm run check                 # 路由/页面/记忆/缓存体检
npm run check -- --typecheck  # 体检 + 类型检查
```
