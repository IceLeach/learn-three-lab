# 项目记忆（memory）

这里存放 **AI 助手与学习者共享的长期上下文**。目标不是写文档给别人看，而是让新会话在 5 分钟内恢复：项目是什么、学到哪、为什么这样决策、有哪些坑。

## 目录

| 文件 | 作用 | 更新时机 |
| --- | --- | --- |
| [PROJECT.md](./PROJECT.md) | 项目事实：技术栈、目录、运行方式、Demo 约定、常见坑 | 项目结构或约定变化时 |
| [LEARNING-PLAN.md](./LEARNING-PLAN.md) | 系统学习路线、阶段目标、验收标准 | 路线调整时 |
| [PROGRESS.md](./PROGRESS.md) | 学习进度、章节记录、会话日志、下一步 | **每次学习/开发结束** |
| [DECISIONS.md](./DECISIONS.md) | 关键技术决策（ADR） | 做出会影响后续的决策时 |
| [QUESTIONS.md](./QUESTIONS.md) | 待确认问题、待补资料 | 出现阻塞或需求不明时 |
| [BOOK-CATALOG.md](./BOOK-CATALOG.md) | 小册 300 节目录快照（仅标题） | 目录变化或重新抓取后 |
| [notes/](./notes/) | 每章/每个主题的学习笔记 | 每完成一个主题 |
| `cache/` | 文档读取工具的本地缓存（git 忽略） | 工具自动维护 |
| `.auth/` | 掘金 Cookie（git 忽略，禁止提交） | `npm run docs -- login` |

## 新会话开场顺序

1. 读 [PROJECT.md](./PROJECT.md) —— 恢复项目上下文。
2. 读 [PROGRESS.md](./PROGRESS.md) —— 确认上次做到哪、下一步是什么。
3. 读 [QUESTIONS.md](./QUESTIONS.md) —— 是否有待用户确认的问题。
4. 需要查资料时，先 `npm run docs -- status` / `catalog`，**优先读缓存**，不要重复抓取。
5. 动手前把本轮目标写进 `PROGRESS.md` 的“本轮目标”，结束后补“结果/遗留”。

## 更新规则

- **事实性内容**放 `PROJECT.md`；**过程性内容**放 `PROGRESS.md`；**观点/取舍**放 `DECISIONS.md`。
- 一条决策一个编号（D001…），写清背景、决定、后果。不要事后改历史，补充新决策即可。
- 笔记文件名：`NNN-主题.md`（如 `001-场景与坐标系.md`），模板见 [notes/_template.md](./notes/_template.md)。
- 每次更新 `PROGRESS.md` 必须写日期（Asia/Shanghai）和“下一步”。
- 代码里验证过的结论才写进笔记；猜测标注“待验证”。

## 隐私与版权

- `memory/.auth/` 与 `memory/cache/` 已在 `.gitignore` 中忽略。
- 小册正文缓存仅用于个人离线学习，不要提交到仓库或二次分发。
- 不要在 `PROGRESS.md`、笔记、提交信息里粘贴 Cookie 或完整付费正文。

## 快速命令

```bash
npm run docs -- status          # 登录态 + 缓存概况
npm run docs -- catalog         # 目录（默认《Three.js 通关秘籍》）
npm run docs -- read 1          # 读第 1 节（优先缓存）
npm run docs -- pull --limit 5  # 批量缓存
npm run docs -- search 阴影     # 搜目录 + 已缓存正文
npm run new:demo -- ShadowDemo --title "阴影"
npm run check -- --typecheck    # 路由/记忆/类型检查
```
