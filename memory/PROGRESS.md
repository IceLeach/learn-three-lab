# 学习进度

> 每次学习/开发结束更新本文件。日期统一用 Asia/Shanghai。状态：⬜ 未开始 / 🔄 进行中 / ✅ 完成 / ⏸ 暂停。

## 总览

| 模块 | 主题 | 状态 | Demo | 笔记 |
| --- | --- | --- | --- | --- |
| M00 | 工程基线 | ✅ | `/cube` | [000-项目基线.md](./notes/000-项目基线.md) |
| M01 | 渲染三件套与动画循环 | 🔄 | `/cube`、`/camera-frustum` | [001](./notes/001-第一个3D场景.md) · [002](./notes/002-dat-gui可视化调试.md) · [003](./notes/003-透视相机与视椎体.md) |
| M02 | 几何体与变换 | 🔄 | `/geometry-basics`、`/points-lines-mesh`、`/mountain-terrain` | [004](./notes/004-BufferGeometry顶点与索引.md) · [005](./notes/005-点线网格模型.md) · [006](./notes/006-随机山脉地形.md) |
| M03 | 材质 | ⬜ | — | ⬜ |
| M04 | 光照与阴影 | ⬜ | — | ⬜ |
| M05 | 纹理与颜色管理 | ⬜ | — | ⬜ |
| M06 | 相机与控制器 | ⬜ | — | ⬜ |
| M07 | 场景图与动画系统 | ⬜ | — | ⬜ |
| M08 | 模型加载 | ⬜ | — | ⬜ |
| M09 | 交互与拾取 | ⬜ | — | ⬜ |
| M10 | 性能与大量物体 | ⬜ | — | ⬜ |
| M11 | Shader 入门 | ⬜ | — | ⬜ |
| M12 | 后处理与渲染管线 | ⬜ | — | ⬜ |
| M13 | 综合项目 | ⬜ | — | ⬜ |

## 本轮目标（2026-12-09）

- [x] 阅读项目，摸清 Umi/React/three 结构
- [x] 建立 `memory/` 长期记忆
- [x] 开发带缓存的小册读取工具，并验证目录/正文/批量/导出/离线
- [x] 增加 demo 脚手架与项目体检工具
- [x] 获取可用的小册访问方式（已购 Cookie 验证通过）
- [x] 按第 4 节重构 `Cube`：cleanup / resize / DPR（首轮）
- [x] 第 5 节：加回 lil-gui 调试面板
- [x] 第 6 节：校准 fov / 视椎体
- [x] 第 7 节：BufferGeometry（M02 开始）
- [x] 第 8 节：点/线/网格模型
- [x] 第 9 节：随机山脉地形（综合练习）
- [ ] 第 10 节：材质颜色和纹理贴图

## 会话日志

### 2026-12-09 · 工具与记忆基线

**做了什么**

- 通读项目：Umi 4 + React 19 + antd 6 + three 0.187，路由在 `config/routes.ts`，目前只有 `/`（Guide）和 `/cube`（Cube）。
- 分析 `Cube`：核心流程正确，但缺少 rAF 取消、controls/renderer dispose、ResizeObserver 和 DPR 处理。
- 新增 `tools/juejin-reader/`：掘金小册 API 读取 + Markdown + 本地缓存 + Cookie 登录，支持 `catalog/read/pull/search/export/cache`。
- 新增 `tools/new-demo.mjs`：一键生成 Three.js 页面并注册路由/导航。
- 新增 `tools/check.mjs`：路由/页面/记忆/缓存/类型检查。
- 建立 `memory/`：PROJECT / LEARNING-PLAN / PROGRESS / DECISIONS / QUESTIONS / notes。
- 验证读取工具：用公开小册《MySQL 是怎样运行的》跑通目录、正文、付费章节空正文识别、缓存命中、离线读取、批量抓取、导出和搜索。
- 验证脚手架：生成 `SmokeTest` 页面 + 路由 + 导航，`tsc --noEmit` 通过后已还原并删除测试文件。
- 验证关键事实：README 指向的小册 `7481132169944498226` 接口返回 `8009 该课程已下架`，匿名不可读，且已不在作者公开小册列表中。
- 修复了 `src`/`src/pages` 缺失的 WRITE_OWNER（Windows 权限诊断脚本），但 DSH 沙箱令牌对既有 `src` 的写权限仍缺失：在沙箱内跑脚手架/构建需要完整权限，用户本机终端不受影响。
- 修复构建：首次 `npm run build` 在 `esbuildHelperChecker` 报 helper 冲突，按提示在 `config/config.ts` 开启 `esbuildMinifyIIFE: true`，重新构建通过（退出码 0）。

**结论/风险**

- 读取工具本身可用；目标小册能否读取取决于账号是否仍有权限 + Cookie。需要用户确认（Q1）。
- 测试产生的 MySQL 缓存已清理，避免污染学习记忆。
- 本机 PowerShell 执行策略拦截 `npm.ps1`/`yarn.ps1`，验证时改用 `node` 直接跑脚本；后续命令用 `npm.cmd`。

**下一步**

1. 用户提供 Cookie（`npm run docs -- login`）或确认替代资料。
2. 若小册可读：`catalog` 拿到目录，回填 `LEARNING-PLAN.md` 的章节映射。
3. 若不可读：改用 three 官方文档 + examples，先推进 M01。
4. 重构 `Cube`：cleanup、ResizeObserver、DPR，写 `001-渲染三件套.md`。

### 2026-12-09 · 小册访问验证 + 目录落库

**做了什么**

- 用户写入已购 Cookie 后执行 `status --ping`：接口返回《Three.js 通关秘籍》，`is_buy = true`，状态 1。
- `catalog` 成功：共 **300 节**，作者字段为“账号基本不登录可以加我微信”。
- 实测正文读取：
  - `read 4`《第一个 3D 场景》：11,480 字符，二次读取 `fromCache = true`；
  - `read 5`《dat.gui 可视化调试》：8,174 字符；
  - `read 300`《VR 全景看房（五）》：3,026 字符；
  - `read intro`《小册介绍》：3,333 字符。
- 缓存统计：1 本 / 4 节 / 35.5 KB。
- 生成 [BOOK-CATALOG.md](./BOOK-CATALOG.md)（仅标题，312 行），并回填 [LEARNING-PLAN.md](./LEARNING-PLAN.md) 的模块映射与项目线。
- 结论：匿名 404/`8009` 只是未登录视角；已购 Cookie 完全可读，Q1 关闭。

**风险/注意**

- 不要 `pull` 全 300 节：会产生 300 次请求且缓存体积大。按学习进度 `read N` 按需缓存，或用 `pull --limit` 分批。
- 第 264 节标题在小册里也写作“（十二）”，是作者原文笔误，按序号引用即可。
- 缓存/续读依赖 `memory/.auth/juejin.cookie`，过期后重新 `login`。

**下一步**

1. 精读第 6 节《深入理解透视相机和视椎体》，对照 `Cube` 的相机参数。
2. 精读第 19 节《场景遍历和世界坐标》，为 M02 打基础。
3. 重构 `Cube`：cleanup、ResizeObserver、DPR，写 `001-渲染三件套.md`。
4. 视需要再读第 32 节《OrbitControls 的常用属性方法》。

### 2026-12-09 · 第 4 节：第一个 3D 场景

**做了什么**

- 按小册第 4 节重写 `/cube`：Scene、BoxGeometry + MeshLambertMaterial、AxesHelper、PointLight、PerspectiveCamera、WebGLRenderer、OrbitControls、rAF 循环。
- 按 React 生命周期补齐：ResizeObserver、aspect 更新、DPR 上限 2、完整 cleanup。
- 有意去掉 lil-gui（第 5 节再加回），让第 4 节保持最小可理解。
- 写 [001-第一个3D场景.md](./notes/001-第一个3D场景.md)：心智模型、7 个概念、原生 vs React 对照、踩坑、8 道自测、7 个动手练习。
- 验证：`tsc --noEmit` 通过；`npm run build` 通过（退出码 0）；`read 4 --offline` 命中永久缓存。
- 视觉验证：启动 dev server 后用无头 Chrome 截图 `/cube`，橙色立方体、坐标轴、光照渐变均正常；截图存 [notes/assets/001-cube.png](./notes/assets/001-cube.png)。
- 缓存策略调整：小册已完结，正文缓存改为永久（D012）。

**本轮结论**

- 第 4 节的核心不是“写出立方体”，而是建立 Scene 树 + Camera 视椎体 + Renderer 输出的心智模型。
- React 里最容易忽略的是卸载清理；这是与小册原生页面的最大差异。

**下一步**

1. 用户完成笔记里的动手练习，确认 fov / 相机位置 / 灯光方向的手感。
2. 第 5 节：给 `/cube` 加 lil-gui，绑定颜色、位置、灯光强度。
3. 第 6 节：精读透视相机与视椎体，回头校准相机参数。

### 2026-12-10 · 第 5 节：dat.gui 可视化调试

**做了什么**

- 用户完成第 4 节三个练习：fov 大小、相机位置、灯光与材质，回答基本正确；已在笔记 002 里补充更精确的解释。
- 给 `/cube` 加 `lil-gui`：立方体（颜色/线框/位置）、灯光（颜色/强度/位置）、相机（fov/自动旋转）、重置场景。
- fov 控件接 `onChange(() => camera.updateProjectionMatrix())`；重置后 `controllersRecursive().updateDisplay()` 同步面板。
- cleanup 增加 `gui.destroy()`，避免路由切换后面板叠加。
- 写 [002-dat-gui可视化调试.md](./notes/002-dat-gui可视化调试.md)：控件类型表、onChange/updateDisplay 两个同步点、踩坑、自测、7 个练习。
- 验证：`tsc --noEmit` 通过；`npm run build` 通过；dev server + 无头 Chrome 截图，面板四个分组均正常显示（截图存 [notes/assets/002-dat-gui.png](./notes/assets/002-dat-gui.png)）。

**本轮结论**

- 第 5 节的核心不是“会用 GUI”，而是理解**数据源 → 控件 → 场景对象**三者的同步方向：控件改对象自动生效；代码改对象后要 `updateDisplay()`。
- fov 控件把第 4 节的观察变成了可交互实验，两个知识点连起来了。

**下一步**

1. 用户完成 002 的练习，尤其是自己加“坐标轴显示”和“背景色”控件。
2. 第 6 节：透视相机与视椎体，解释 fov 对透视强度、裁剪和 aspect 的影响。
3. 然后进入第 7 节 BufferGeometry，开始 M02。

### 2026-12-11 · 第 6 节：透视相机与视椎体

**用户练习复盘**

- 第 5 节练习：坐标轴 checkbox、背景色控件都已加好，`tsc` 通过。
- 发现一个典型遗漏：新增控件没有纳入“重置场景”，点重置后坐标轴/背景色不会恢复。
- 已把两个控件收进“场景”分组，并把 `axesHelper.visible` 与 `backgroundState.color` 纳入重置；`obj` 改名为语义化的 `backgroundState`，`onChange` 补上括号。
- fov 练习回答正确：20→100 占比变小、广角效应变大。

**做了什么**

- 新增 `/camera-frustum`：主相机 + `debugCamera` + `CameraHelper`，GUI 调 fov/aspect/near/far。
- 关键同步：`debugCamera.updateProjectionMatrix()` + `cameraHelper.update()`；`near >= far` 时自动修正。
- 写 [003-透视相机与视椎体.md](./notes/003-透视相机与视椎体.md)：6 个平面、可视高度公式、near/far 裁剪、双相机原因、踩坑、自测、7 个练习。
- 验证：`tsc --noEmit` 通过；dev server + 无头 Chrome 截图，视椎体线框与面板正常（[notes/assets/003-camera-frustum.png](./notes/assets/003-camera-frustum.png)）；`/cube` 场景分组正常。

**本轮结论**

- 视椎体不是抽象概念：`fov` 控制上下张角，`aspect` 控制左右，`near/far` 控制前后；距离 `d` 处的可视高度 = `2*d*tan(fov/2)`。
- “加控件”不是结束：新增可调状态必须同时考虑初始化、重置、清理和面板同步。

**下一步**

1. 用户完成 003 的练习，尤其是给 `debugCamera.position.z` 加滑条。
2. 第 7 节 BufferGeometry：顶点、索引、法线、UV，手写三角形/立方体。
3. 然后第 8 节点/线/网格模型，进入 M02。

### 2026-12-14 · 第 6 节练习复盘

**用户完成情况**

- near 100→250：观察到可视范围变小，方向正确；补充精确解释：近裁剪面本身变大，缩小的是 near–far 的纵深。
- aspect 1/1：视椎体变正方形，正确。
- 给 `debugCamera.position.z` 加了滑条（第 97 行），但拖动无效果——暴露了 CameraHelper 的矩阵更新问题。
- near=0：视野消失，并查到官方文档明确 near 必须大于 0，正确。

**修复**

- 根因：`debugCamera` 不在 scene 中，`matrixWorld` 不会自动更新；`CameraHelper.matrix` 引用它，但 `cameraHelper.update()` 只重算投影线框，不重算变换矩阵。
- `updateFrustum` 增加：`debugCamera.updateMatrixWorld()` + `cameraHelper.updateMatrixWorld(true)`。
- 重置函数改为直接调用 `updateFrustum()`；`position.z` 滑条现在有效。
- 在 003 笔记新增“练习复盘”，并补充 near=0 的投影矩阵原因。

**验证**

- `tsc --noEmit` 通过。
- 浏览器级验证：用 CDP 把 GUI 的 z 滑条从 0 改到 -200，视椎体整体沿 -z 后移；截图存 [notes/assets/003-z-moved.png](./notes/assets/003-z-moved.png)。
- 下一节：第 7 节 BufferGeometry，开始 M02。

### 2026-12-14 · 第 7 节：BufferGeometry

**做了什么**

- 新增 `/geometry-basics`：手写四边形，索引版 4 顶点 + 6 索引，不索引版 6 顶点。
- GUI 显示顶点数/索引数，支持切换索引、线框、颜色、坐标轴、重置。
- 写 [004-BufferGeometry顶点与索引.md](./notes/004-BufferGeometry顶点与索引.md)：position/index、两种存法对比、Plane/Box 实际数据、Box 为什么是 24 个 position 顶点、踩坑、自测、练习。
- 验证：`tsc --noEmit` 通过；浏览器截图 + CDP 实际切换“线框 + 不使用索引”，面板从 4/6 变为 6/0，线框显示两个三角形（[004-buffer-geometry.png](./notes/assets/004-buffer-geometry.png)、[004-wireframe.png](./notes/assets/004-wireframe.png)）。

**本轮结论**

- `Mesh` 的几何体本质是“顶点 + 三角形 + 索引”；索引是显存优化，不改变渲染结果。
- `BoxGeometry` 的 position 是 24 个顶点（每面 4 个，为了独立法线/UV），不是 8 个，也不是 36 个；36 是索引数。

**下一步**

1. 用户完成 004 的练习，重点是用 5 个顶点把四边形拆成 4 个三角形。
2. 第 8 节：点模型、线模型、网格模型，把“数据”和“绘制方式”分开。
3. 之后第 9 节随机山脉地形，开始综合运用几何体。

### 2026-12-14 · 第 8 节：点、线、网格模型

**用户练习复盘**

- 第 7 节理解正确：4/6 是“4 个实际点 + 6 个索引（复用）”，6/0 是“6 个实际点、无索引”。
- 用户把四边形改成 4 个三角形（5 顶点 + 12 索引）；已把不索引版同步为 12 顶点，面板数字更新为 5/12 ↔ 12/0，并截图验证线框确实是 4 个三角形。

**做了什么**

- 新增 `/points-lines-mesh`：同一份 4 个顶点，分别渲染 `Points`、`Line`、`LineLoop`、`LineSegments`、`Mesh`。
- GUI：渲染方式、点大小、Mesh 线框、面剔除、坐标轴、重置；图元信息只读显示。
- 写 [005-点线网格模型.md](./notes/005-点线网格模型.md)：三种模型、Line/LineLoop/LineSegments 区别、正反面、分段、踩坑、自测、练习。
- 验证：`tsc --noEmit` 通过；浏览器截图 + CDP 切换 LineLoop/Mesh 正常，Mesh 线框显示 2 个三角形（[005-points.png](./notes/assets/005-points.png)、[005-lineloop.png](./notes/assets/005-lineloop.png)、[005-mesh.png](./notes/assets/005-mesh.png)）。

**本轮结论**

- 几何体是“数据”，`Points/Line/LineSegments/LineLoop/Mesh` 是“画法”；
- `Line` 按顶点顺序连线，`LineLoop` 收尾，`LineSegments` 每两个点一组；
- `Mesh` 才有三角形与正反面，材质 `side` 决定单面/双面。

**下一步**

1. 用户完成 005 的练习，重点体验 `Line`、`LineLoop`、`LineSegments` 的线段数量差异。
2. 第 9 节：随机山脉地形，开始综合运用 BufferGeometry + 光照/材质。
3. 之后第 10 节纹理，进入 M05。

### 2026-12-14 · 第 9 节：随机山脉地形

**用户练习复盘**

- 第 8 节三种线模型、面剔除理解正确。
- 用户给 demo 加了 2 个顶点（共 6 个）和 PlaneMesh 模式；已同步 GUI 图元数量（6 点 / 5 线 / 6 线 / 3 线 / 2 三角形 / 12 三角形），并补上 planeGeometry 的 dispose。
- 用户发现 `PlaneGeometry` 没有 `.position`：已在 005 笔记解释 `mesh.position`（Object3D 变换）与 `geometry.attributes.position`（顶点数据）的区别。

**做了什么**

- 新增 `/mountain-terrain`：`PlaneGeometry(300,300,100,100)` + `simplex-noise` 生成地形。
- 支持噪声缩放、高度、起伏动画、自动旋转、线框、颜色、坐标轴、重置。
- 写 [006-随机山脉地形.md](./notes/006-随机山脉地形.md)：噪音 vs 随机、顶点读写、needsUpdate、旋转、动画、法线坑、练习。
- 验证：`tsc --noEmit` 通过；浏览器截图地形正常（[006-mountain-terrain.png](./notes/assets/006-mountain-terrain.png)），面板显示 10201 顶点 / 20000 三角形。

**本轮结论**

- 地形 = 高分段平面 + 连续噪音高度 + 旋转；`positions.setZ` 改的是本地 z。
- `needsUpdate` 是顶点改动的开关；受光材质还需要重算法线。

**下一步**

1. 用户完成 006 的练习，重点尝试换成 Lambert/Standard 并 `computeVertexNormals()`。
2. 第 10 节：材质颜色和纹理贴图，进入 UV 与颜色空间。
3. 之后第 11 节 UV 与 UV 动画。

## 章节/主题记录

| 日期 | 主题 | Demo | 关键收获 | 笔记 |
| --- | --- | --- | --- | --- |
| 2026-12-09 | 项目基线 | `/cube` | 理解了现有渲染流程与 5 处待改进点 | [000](./notes/000-项目基线.md) |
| 2026-12-09 | 第一个 3D 场景（第 4 节） | `/cube` | Scene/Camera/Renderer 分工、视椎体、r155+ 光照单位 | [001](./notes/001-第一个3D场景.md) |
| 2026-12-10 | dat.gui 可视化调试（第 5 节） | `/cube` | 控件类型、onChange、updateDisplay、GUI 销毁 | [002](./notes/002-dat-gui可视化调试.md) |
| 2026-12-11 | 透视相机与视椎体（第 6 节） | `/camera-frustum` | 视椎体 6 平面、near/far 裁剪、CameraHelper 双相机 | [003](./notes/003-透视相机与视椎体.md) |
| 2026-12-14 | BufferGeometry（第 7 节） | `/geometry-basics` | 顶点/索引、索引复用、Box 24 顶点 | [004](./notes/004-BufferGeometry顶点与索引.md) |
| 2026-12-14 | 点、线、网格模型（第 8 节） | `/points-lines-mesh` | Points/Line/LineLoop/LineSegments/Mesh、正反面 | [005](./notes/005-点线网格模型.md) |
| 2026-12-14 | 随机山脉地形（第 9 节） | `/mountain-terrain` | 分段平面、simplex-noise、顶点位移、needsUpdate | [006](./notes/006-随机山脉地形.md) |

## 待办池

- [x] M01：`Cube` 第 4 节基线重构（cleanup / resize / DPR）
- [x] 第 5 节：lil-gui 面板（颜色、位置、灯光强度）
- [x] 第 6 节：透视相机与视椎体
- [x] 第 7 节：BufferGeometry 手写四边形
- [x] 第 8 节：点/线/网格模型
- [x] 第 9 节：随机山脉地形
- [ ] 第 10 节：材质颜色和纹理贴图
- [ ] 精读小册 19 / 32，并做笔记
- [ ] 给 `ThreePage` 增加可选的 `onResize`/状态槽？先不抽象，避免过度设计
- [ ] M02：`GeometryPlayground`
- [ ] 建立“性能基线”记录表（draw calls / triangles / fps）
- [x] 小册目录映射表（见 LEARNING-PLAN）
- [ ] 视需要引入 `stats.js` 或自写 FPS 面板（不新增依赖优先）
