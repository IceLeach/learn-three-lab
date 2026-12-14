# 项目事实：learn-three-lab

> 只记录**可验证的项目事实**与稳定约定。学习路线见 [LEARNING-PLAN.md](./LEARNING-PLAN.md)，进度见 [PROGRESS.md](./PROGRESS.md)。

## 1. 定位

一个用于 **系统学习 Three.js** 的实验场：每个知识点一个独立路由页面，配合 AI 助手阅读小册、写 demo、做复盘。

学习主线参考神光（zxg_神说要有光）的[《Three.js 通关秘籍》](https://juejin.cn/book/7481132169944498226)。
✅ 2026-12-09 验证：匿名访问仍是 404/`8009`，但**已购账号 Cookie 可以正常读取**，目录共 **300 节**，正文可读。完整目录见 [BOOK-CATALOG.md](./BOOK-CATALOG.md)。

## 2. 技术栈

| 层 | 选型 | 实际版本 |
| --- | --- | --- |
| 构建/框架 | Umi 4（React 19） | umi 4.7.40 / react 19.3.1 |
| 语言 | TypeScript | 7.0.2 |
| UI | Ant Design 6 | antd 6.7.2 |
| 3D | three | 0.187.0 |
| 类型 | @types/three | 0.187.0 |
| 辅助 | simplex-noise、lodash、ahooks、dayjs | 见 `package.json` |
| 包管理 | yarn（README）/ npm（本机可用 npm.cmd） | yarn.lock |

**没有**安装 React Three Fiber、drei、postprocessing、物理引擎；当前是纯 three.js + React 宿主。

## 3. 运行与环境

```bash
npm install            # 或 yarn
npm run start          # umi dev，默认 http://localhost:8000
npm run build          # 产物 dist/
npm run typecheck      # tsc --noEmit
npm run check          # 路由/记忆/缓存体检，可加 -- --typecheck
```

Windows 本机注意：PowerShell 执行策略会拦截 `npm.ps1` / `yarn.ps1`，用 **`npm.cmd`**、`yarn.cmd`，或在 cmd.exe 里执行。Node 当前为 v22.22.1，低于 `engines` 声明的 `>=24`，但项目可运行；升级 Node 前先确认 Umi/依赖兼容。

DSH 沙箱注意：在**已存在的 `src/` 目录**里由 Node 子进程创建文件/目录会报 `EPERM`（沙箱令牌缺少对旧目录的继承写权限，`tools/`、`memory/` 等新建目录不受影响）。因此在本会话里跑 `new-demo`、`umi` 等需要写 `src/` 的命令时要用完整权限；用户自己的终端不受此限制。曾用 `diagnose-windows-sandbox-acl` 修复过 `src` 与 `src/pages` 的 WRITE_OWNER，但沙箱写权限仍需完整权限模式。

环境变量：`.env.dev` 只有 `ROUTE_BASE=/`。`config/config.ts` 用 `dotenv` 读取 `.env.${REACT_APP_ENV}`，并注入 `define`。

构建注意：Umi 4.7 + 多 chunk 会在 `esbuildHelperChecker` 报 helper 冲突，`config/config.ts` 已开启 `esbuildMinifyIIFE: true` 规避；`npm run build` 已验证通过（2026-12-09）。

## 4. 目录结构

```
config/
  config.ts          # Umi 配置：路由、base、initialState、model
  routes.ts          # 路由表（新增页面要改这里）
src/
  app.ts             # getInitialState（当前为空）
  layouts/
    GlobalLayout.tsx # antd ConfigProvider + App + Outlet
    theme.ts         # antd 主题
  components/
    ThreePage/       # 铺满父容器的黑色画布容器（ref 转发）
    PageLoading/     # initialState loading
    Icon/
  pages/
    Guide/           # 首页导航
    Cube/            # 第一个 3D 场景 + lil-gui 调试
  overrides.less     # 全局样式：body/#root 100vh、滚动条
  .umi/              # Umi 生成，git 忽略
tools/
  juejin-reader/     # 小册读取 + 缓存（见其 README）
  new-demo.mjs       # 脚手架：页面 + 路由 + 导航
  check.mjs          # 项目体检
memory/              # AI 长期记忆（本目录）
```

路径别名：`@` → `src`（Umi 默认）。three addons 用 `three/addons/...`（如 `OrbitControls`、`lil-gui.module.min.js`）。

## 5. 现有页面

### `/` Guide
antd `Typography` 导航页，列出所有 demo 的 `<Link>`。新增 demo 时同步加一条。

### `/cube` Cube（小册第 4 节基线）

2026-12-09 按小册第 4 节重构，作为 M01 的第一个学习 demo：

- `Scene` + 深色 `background`。
- `BoxGeometry(100,100,100)` + `MeshLambertMaterial({ color: 'orange' })`，位于原点。
- `AxesHelper(200)`（红 x / 绿 y / 蓝 z）。
- `PointLight(0xffffff, 10000)`，位置 `(80,80,80)`。
- `PerspectiveCamera(60, aspect, 1, 1000)`，相机在 `(200,200,200)` 看向原点。
- `WebGLRenderer({ antialias: true })`，DPR 上限 2，canvas CSS 100% × 100% append 到 `ThreePage` 容器。
- `OrbitControls`：鼠标拖动旋转、滚轮缩放。
- `lil-gui` 调试面板（第 5 节）：立方体颜色/线框/位置、灯光颜色/强度/位置、相机 fov/自动旋转、场景坐标轴/背景色、重置场景。
- `requestAnimationFrame` 渲染循环。

已按 React 生命周期补齐：

- `ResizeObserver` 监听容器，更新 `renderer.setSize` 与 `camera.aspect`；
- 卸载时取消 rAF、断开 observer、`gui.destroy()`、`controls.dispose()`、geometry/material/renderer dispose、移除 canvas。

下一节：

- 第 6 节《深入理解透视相机和视椎体》：校准 fov / aspect / near / far 的直觉。

### `/camera-frustum` CameraFrustum（小册第 6 节）

2026-12-11 新增，用于把透视相机的视椎体可视化：

- 主相机 `PerspectiveCamera(60, aspect, 1, 2000)` 位于 `(320,240,380)`，看向 `(0,0,-120)`，作为观察者。
- 被观察相机 `debugCamera = PerspectiveCamera(20, 16/9, 100, 300)`，默认在原点朝 -z。
- `CameraHelper(debugCamera)` 画出视椎体线框。
- `AxesHelper(300)` 提供空间参照。
- GUI：fov / aspect / near / far、显示视椎体/坐标轴、重置。
- 改参数时同时调用 `debugCamera.updateProjectionMatrix()` 与 `cameraHelper.update()`；`near >= far` 时自动修正 far。
- 清理：helper 的 geometry/material、GUI、controls、renderer 全部释放。

### `/geometry-basics` GeometryBasics（小册第 7 节）

2026-12-14 新增，用于理解 `BufferGeometry`：

- 用 `Float32Array` + `BufferAttribute` 手写一个居中的四边形（-50..50，位于 XY 平面），练习后拆成 4 个三角形。
- 索引版：5 个 position 顶点 + 12 个索引（4 个三角形共享中心点）。
- 不索引版：12 个 position 顶点（每个三角形各存一份，重复 8 个）。
- GUI：顶点数/索引数只读显示（5/12 ↔ 12/0）、索引开关、线框、颜色、坐标轴、重置。
- `MeshBasicMaterial` + `DoubleSide`，先专注几何结构，不引入光照变量。
- 清理：两份 geometry、material、GUI、controls、renderer 全部释放。

### `/points-lines-mesh` PointsLinesMesh（小册第 8 节）

2026-12-14 新增，用于对比三种渲染方式：

- 同一份顶点（初始 4 个，练习后 6 个）分别创建 `Points`、`Line`、`LineLoop`、`LineSegments`、`Mesh`。
- 点/线使用不带索引的 geometry；`Mesh` 使用带索引的 geometry（2 个三角形）。
- 另加 `PlaneMesh`（`PlaneGeometry(100,100,2,3)`）作为分段对比。
- GUI：渲染方式下拉、点大小、Mesh 线框、面剔除（FrontSide/DoubleSide/BackSide）、坐标轴、重置。
- 图元信息只读显示：6 个点 / 5 条线段 / 6 条线段 / 3 条线段 / 2 个三角形 / 12 个三角形。
- 清理：两份 geometry、planeGeometry、5 个材质、GUI、controls、renderer 全部释放。

### `/mountain-terrain` MountainTerrain（小册第 9 节）

2026-12-14 新增，BufferGeometry 的第一个综合实战：

- `PlaneGeometry(300,300,100,100)`，101×101 = 10201 顶点、20000 三角形。
- `simplex-noise` 的 `createNoise2D()` 根据 x/y 生成连续高度。
- `rotateX(-Math.PI/2)` 把 XY 平面转成 XZ 地形。
- GUI：噪声缩放、高度、起伏动画、自动旋转、线框、颜色、坐标轴、重置。
- 动画用 `Math.sin(time + x)` 叠加，每帧 `positions.needsUpdate = true`。
- 使用 `MeshBasicMaterial` 线框，暂不处理法线；换受光材质需 `computeVertexNormals()`。
- 清理：geometry、material、GUI、controls、renderer 全部释放。

### 基线渲染参数（three r187）

- 颜色管理默认开启（`ColorManagement.enabled = true`），渲染器默认 `outputColorSpace = SRGBColorSpace`。
- 自 r155 起灯光按物理单位计算，`PointLight` 的 `intensity` 需要用较大数值（如 10000）并受 `decay` 影响；旧的 `useLegacyLights` 已移除。
- 容器必须有明确高度，否则 `clientHeight = 0`，canvas 不可见。

## 6. Demo 约定

1. **一个知识点一个页面**，目录 `src/pages/<PascalName>/index.tsx`，默认导出组件。
2. 用 `ThreePage` 承载画布：`<ThreePage ref={containerRef} />`；它自身 `width/height:100%`、黑底。
3. 所有 three 对象在 `useEffect` 内创建；返回的 cleanup 必须释放：
   - `cancelAnimationFrame`
   - `ResizeObserver.disconnect`
   - `controls.dispose()`
   - geometry / material / texture `.dispose()`
   - `renderer.dispose()`、`renderer.domElement.remove()`
   - GUI `.destroy()`
4. 尺寸自适应用 `ResizeObserver` 监听容器，`renderer.setSize(w, h, false)` + `camera.updateProjectionMatrix()`。
5. 像素比 `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`。
6. 优先 `Clock` 的 `delta` 驱动动画，避免帧率相关速度。
7. 资源型 demo（模型/纹理）放 `public/`，用绝对路径 `/xxx` 加载；加载失败要 `console.error` 并显示占位。
8. 动画/交互参数需要调的时候用 `lil-gui`，但记得 `destroy()`。
9. 新页面用脚手架生成，避免漏路由/导航：

```bash
npm run new:demo -- ShadowDemo --title "光照与阴影"
```

## 7. 常见坑清单

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 画布全黑/尺寸为 0 | 容器未布局或高度为 0 | 父级给高度；挂载后读 `clientWidth/Height`；用 ResizeObserver |
| 窗口缩放后画面拉伸 | 未更新 `camera.aspect` | resize 时更新并 `updateProjectionMatrix()` |
| 切换路由后 GPU 内存上涨 | 未 dispose | cleanup 释放 geometry/material/texture/renderer |
| 灯光怎么调都不亮 | r155+ 物理光照单位 | 提高 intensity、检查 decay/distance、加环境光 |
| 贴图颜色发灰/过曝 | 颜色空间 | 颜色贴图设 `texture.colorSpace = SRGBColorSpace` |
| 阴影不显示 | 未开 `renderer.shadowMap.enabled` 或物体未 cast/receive | 同时设置灯光 `castShadow`、mesh `castShadow/receiveShadow` |
| `three/addons` 找不到类型 | 路径未解析 | 确认 `@types/three` 与 `tsconfig`；沿用现有 import 写法 |
| GUI 面板重复 | 热更新/重复挂载 | 在 cleanup 中 `gui.destroy()` |
| npm 命令报“无法加载 npm.ps1” | Windows 执行策略 | 用 `npm.cmd` 或 cmd.exe |

## 8. 文档与工具

- 小册读取：`tools/juejin-reader/`，详见 [README](../tools/juejin-reader/README.md)。
- 已购账号 Cookie 已验证可读 300 节；目录离线快照：[BOOK-CATALOG.md](./BOOK-CATALOG.md)。
- 登录 Cookie 存 `memory/.auth/juejin.cookie`（git 忽略），由 `npm run docs -- login` 写入。
- 正文缓存 `memory/cache/juejin/<bookletId>/`（git 忽略），**永久有效**（小册已完结、不再更新）；目录 12 小时。
- 助手工作约定见根目录 [AGENTS.md](../AGENTS.md)。
