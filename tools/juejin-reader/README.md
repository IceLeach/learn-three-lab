# 掘金小册读取工具

读取 [《Three.js 通关秘籍》](https://juejin.cn/book/7481132169944498226) 等掘金小册正文，**优先读本地缓存**，避免反复请求接口。

- 零依赖：只用 Node 内置模块，无需安装额外包。
- 正文质量高：优先使用接口的 `markdown_show` 字段，直接落 Markdown。
- 登录态：需要已购账号的 Cookie；只存本地，已 git 忽略。
- 防抖：目录 12 小时缓存；**正文永久缓存**（小册已完结，不再更新）；批量抓取默认 800ms 间隔，连续失败自动停止。

## 快速开始

```bash
# 1. 查看状态（不联网）
npm run docs -- status

# 2. 配置已登录 Cookie（交互粘贴，不回显）
npm run docs -- login

# 3. 拉目录
npm run docs -- catalog

# 4. 读第 1 节（首次联网，之后走缓存）
npm run docs -- read 1

# 5. 批量缓存前 10 节
npm run docs -- pull --limit 10
```

> Windows 本机如果 `npm` 被执行策略拦截，用 `npm.cmd` 前缀。

## Cookie 怎么拿

1. 浏览器登录掘金，确认能打开已购小册。
2. 打开开发者工具 → **Network** → 刷新页面 → 随便点一个 `juejin.cn` 请求。
3. 在 **Request Headers** 里找到 `Cookie:`，复制整行值（或从 Application → Cookies 里复制需要的字段）。
4. 执行 `npm run docs -- login`，粘贴后回车。

只需要会话字段（`sessionid` / `sessionid_ss` 等）。Cookie 等价于登录凭据：

- 只写入 `memory/.auth/juejin.cookie`（权限 600）或环境变量 `JUEJIN_COOKIE`；
- 终端只显示掩码；
- `memory/.auth/` 已在 `.gitignore` 中；
- 不要粘贴到聊天、issue、提交信息里。

验证登录态：

```bash
npm run docs -- status --ping
```

成功会显示小册名和“已购买/可读”；失败会给出错误码和提示。

## 命令

| 命令 | 说明 | 常用选项 |
| --- | --- | --- |
| `login` | 保存 Cookie 并验证 | `--cookie "..."`、`--file <path>`、`--stdin`、`--no-verify` |
| `status` | 登录态 + 缓存统计 | `--ping`（实际请求一次） |
| `catalog` | 查看目录 | `--refresh`、`--offline`、`--json` |
| `read <n\|id\|intro>` | 读一节，打印 Markdown | `--refresh`、`--offline`、`--json`、`--raw` |
| `pull` | 批量抓取并缓存 | `--limit N`、`--delay ms`、`--force`、`--free-only` |
| `search <关键词>` | 搜目录 + 已缓存正文 | `--limit N`、`--json` |
| `export` | 合并已缓存章节为 Markdown | `--out <path>` |
| `cache stats\|prune\|clear` | 缓存管理 | `prune/clear` 需 `--yes` |
| `help` | 帮助 | |

通用选项：

- `--book <booklet_id>`：指定小册，默认 `7481132169944498226`。
- `--refresh`：忽略缓存，强制联网。
- `--offline`：只用缓存，绝不联网；适合复习和断网。

## 缓存策略

```
memory/cache/juejin/<bookletId>/
  book.json                    # 目录 + 元信息（12h）
  index.json                   # 已缓存章节索引
  sections/
    <sectionId>.md             # 正文（永久）
    <sectionId>.meta.json      # 标题、来源、抓取时间、hash、字节数
  _exports/                    # export 输出
```

- **读正文**：缓存永久有效，命中后不再请求网络；`--refresh` 才重新抓。
- **目录**：12 小时内直接用；刷新失败会自动回退到旧目录并告警。
- **空正文**：付费章节在未登录/未购买时返回空字符串，工具会识别为“无权限”，**不写缓存**，避免把失败状态固化。
- **清理**：默认永久保留；`cache prune --yes` 仅在设置了 `JUEJIN_SECTION_TTL_DAYS` 时删除超期正文；`cache clear --yes` 清空。
- 缓存目录已在 `.gitignore`，防止付费内容进入仓库。

## 实现结构

```
cli.mjs                 命令行入口、输出格式
lib/config.mjs          路径、默认小册、TTL、节流
lib/auth.mjs            Cookie 读取/保存/脱敏、请求头
lib/api.mjs             掘金接口、错误码映射、正文提取
lib/book.mjs            目录构建、章节解析、读正文（缓存优先）
lib/cache.mjs           缓存读写、索引、统计、清理
lib/html-to-markdown.mjs  旧数据的 HTML → Markdown 兜底
```

接口（非公开，可能变更）：

- `POST https://api.juejin.cn/booklet_api/v1/booklet/get`，body `{ booklet_id }`
- `POST https://api.juejin.cn/booklet_api/v1/section/get`，body `{ section_id }`

已知错误码：

| err_no | 含义 | 处理 |
| --- | --- | --- |
| 0 | 成功 | — |
| 2 | 参数错误 | 检查命令参数 |
| 8009 | 小册已下架 | 已购账号仍可能可读，需 Cookie；否则换资料 |
| 空正文 | 未登录/未购买 | 配置已购 Cookie |

## 排障

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| `8009` | 小册下架/无权限 | 先确认账号是否已购；用 `status --ping` 验证 |
| 章节正文为空 | Cookie 失效/未购买 | 重新 `login`；确认浏览器里能读 |
| 请求超时/网络错误 | 代理、DNS、掘金限制 | 检查网络；稍后重试；已自动重试 2 次 |
| 目录为空 | 未登录/已下架 | 同上 |
| 中文乱码 | 终端编码 | 用 `--json` 或重定向到文件；文件本身是 UTF-8 |
| 缓存不更新 | 目录缓存未过期，或正文已永久缓存 | 加 `--refresh` |

## 安全与合规

- 仅用于个人学习，不用于批量分发、倒卖或公开镜像。
- 工具不绕过付费：没有权限时正文为空，工具只做“读取 + 缓存”，不做破解。
- 请遵守掘金用户协议与版权规定。
