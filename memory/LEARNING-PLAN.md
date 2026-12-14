# Three.js 系统学习路线

> 主线资料：[《Three.js 通关秘籍》](https://juejin.cn/book/7481132169944498226)。
> 小册目录暂时无法获取（见 [QUESTIONS.md](./QUESTIONS.md) Q1），所以本路线先按**能力地图**组织；拿到目录后再做“章节 ↔ 模块”映射，不改变模块划分。

## 学习原则

1. **一个知识点 = 一个可运行 demo + 一篇笔记 + 一次自测**。只看不写不算完成。
2. 先跑通最小示例，再逐步加参数；每加一个参数都要能说清“它改变了什么”。
3. 每章至少做一次 **脱离教程重写**：关掉参考代码，从空文件写出核心 30 行。
4. 性能意识前置：从第一个 demo 就记录 draw call、三角形数、帧率。
5. 遇到 API 变更先查 three 源码/官方 examples，再查小册；以当前安装版本 `three@0.187.0` 为准。

## 单章工作流

```
读（小册/文档 20%）→ 写最小 demo（40%）→ 改参数/加交互（30%）→ 笔记 + 自测（10%）
```

完成标准（全部满足才算 ✅）：

- [ ] `src/pages/<Name>` 有可运行 demo，路由和导航已注册
- [ ] 卸载无泄漏（rAF/controls/renderer/geometry/material/GUI）
- [ ] `npm run typecheck` 通过
- [ ] `memory/notes/NNN-主题.md` 已写，包含“关键 API / 踩坑 / 自测”
- [ ] `memory/PROGRESS.md` 状态更新为 ✅，并写下一步

## 阶段与模块

### 阶段 A：渲染基础

#### M00 工程基线 ✅
- 目标：跑通 Umi + React + three，理解页面/画布/路由的关系。
- 关键：`ThreePage`、`useEffect` 生命周期、`WebGLRenderer`、`requestAnimationFrame`。
- 产物：`/cube` 基线页面。
- 验收：能解释“React 组件卸载后 three 资源去哪了”。

#### M01 渲染三件套与动画循环 🔄
- 目标：吃透 `Scene` / `PerspectiveCamera` / `WebGLRenderer`，建立坐标感。
- 关键 API：`PerspectiveCamera(fov, aspect, near, far)`、`renderer.setSize/setPixelRatio`、`Clock`、`AxesHelper`、`GridHelper`。
- 练习：`CameraBasics` —— 三视图切换（前/顶/透视），实时显示相机坐标。
- 验收：能徒手写出 resize + 动画循环 + 正确清理；能解释 fov/aspect/near/far 的影响。
- 现有 `Cube` 的重构就是本章作业（补 cleanup、ResizeObserver、DPR）。

#### M02 几何体与变换
- 目标：理解 `BufferGeometry` 的数据结构、局部/世界坐标、矩阵变换。
- 关键 API：`BoxGeometry`、`SphereGeometry`、`BufferGeometry.setAttribute`、`Float32BufferAttribute`、`Object3D.position/rotation/scale`、`Group`、`updateMatrixWorld`。
- 练习：`GeometryPlayground` —— 同一份顶点数据用 `Points`/`LineSegments`/`Mesh` 三种方式渲染。
- 验收：能解释 `position/rotation/scale` 与 `matrix` 的关系；能自己构造一个三角形 geometry。

#### M03 材质
- 目标：知道什么时候用哪种材质，理解 PBR 基本参数。
- 关键 API：`MeshBasicMaterial`、`MeshLambertMaterial`、`MeshPhongMaterial`、`MeshStandardMaterial`、`MeshPhysicalMaterial`；`side`、`transparent`、`opacity`、`depthWrite`、`roughness`、`metalness`、`envMap`。
- 练习：`MaterialLab` —— 同一球体并排 6 种材质，GUI 切换线框/透明/双面。
- 验收：能说清 Lambert/Phong/Standard 的差异与开销；能解释透明物体排序问题。

#### M04 光照与阴影
- 目标：建立“光源类型 → 阴影相机 → 阴影质量/开销”的完整认知。
- 关键 API：`AmbientLight`、`DirectionalLight`、`PointLight`、`SpotLight`、`HemisphereLight`；`castShadow`、`shadow.mapSize`、`shadow.camera`、`shadow.bias`、`renderer.shadowMap.type`。
- 练习：`LightingLab` —— 白天/夜晚/舞台三套灯光预设，阴影开关对比。
- 验收：能解释 r155+ 物理光照单位；能调出无明显阴影瑕疵（acne/peter-panning）的场景。

#### M05 纹理与颜色管理
- 目标：掌握 UV、采样参数、颜色空间和常见贴图类型。
- 关键 API：`TextureLoader`、`CanvasTexture`、`texture.wrapS/T`、`repeat`、`offset`、`anisotropy`、`colorSpace`、`generateMipmaps`；`MeshStandardMaterial.map/normalMap/roughnessMap/aoMap`。
- 练习：`TextureLab` —— 用 Canvas 动态生成棋盘格/文字贴图，对比 `SRGBColorSpace` 开/关。
- 验收：能解释为什么颜色贴图要设 sRGB、法线贴图不能设；能处理非 2 的幂尺寸。

### 阶段 B：场景、资产与动画

#### M06 相机与控制器
- 目标：熟练切换透视/正交相机，做出可控的观察体验。
- 关键 API：`OrthographicCamera`、`OrbitControls`（`enableDamping`、`min/maxDistance`、`maxPolarAngle`、`target`）、`camera.lookAt`、`getWorldDirection`。
- 练习：`CameraTour` —— 点击导航点，相机平滑移动到预设机位（手写 lerp 或 tween）。
- 验收：能解释透视/正交的适用场景；能避免控制器与自定义动画打架。

#### M07 场景图与动画系统
- 目标：理解父子变换、遍历、以及 `AnimationMixer` 的关键帧动画。
- 关键 API：`Group`、`scene.traverse`、`object.getWorldPosition`、`AnimationMixer`、`AnimationClip`、`KeyframeTrack`、`mixer.update(delta)`。
- 练习：`SolarSystem` —— 太阳/地球/月球三级父子关系 + 自转/公转。
- 验收：能解释“子物体坐标是相对父物体”的后果；能手动创建 clip 并播放。

#### M08 模型加载
- 目标：把真实资产（GLTF/GLB）接进场景，处理压缩与动画。
- 关键 API：`GLTFLoader`、`DRACOLoader`、`KTX2Loader`、`MeshoptDecoder`、`LoadingManager`、`gltf.scene`、`gltf.animations`。
- 练习：`ModelViewer` —— 加载一个带动画的 GLB，播放/暂停/切换动画，显示包围盒。
- 验收：能处理加载失败、进度、释放；知道 DRACO/KTX2 解码器的路径配置。

#### M09 交互与拾取
- 目标：用鼠标/触摸与 3D 对象交互。
- 关键 API：`Raycaster`、`setFromCamera`、`intersectObjects`、NDC 坐标换算、`pointerdown/move/up`、`layers`。
- 练习：`Picker` —— hover 高亮、点击选中、拖拽移动地面上的物体。
- 验收：能正确处理 canvas 偏移和 DPR；能限制只拾取指定 layer。

### 阶段 C：性能与图形学

#### M10 性能与大量物体
- 目标：理解 draw call/三角形/带宽瓶颈，能选对批量渲染方案。
- 关键 API：`InstancedMesh`、`BufferGeometryUtils.mergeGeometries`、`BatchedMesh`、`LOD`、`frustumCulled`、`renderer.info`。
- 练习：`InstancingBench` —— 1 万个立方体，对比普通 Mesh / InstancedMesh 的帧率与 draw call。
- 验收：能读懂 `renderer.info.render`；能说出 InstancedMesh 的适用与限制（独立材质/拾取）。

#### M11 Shader 入门
- 目标：从“调参数”进入“写像素”，理解 GPU 管线。
- 关键 API：`ShaderMaterial`、`uniforms`、`vertexShader`/`fragmentShader`、`varying`、`gl_Position`、`modelViewMatrix`、`projectionMatrix`、`uv`。
- 练习：`ShaderLab` —— 用噪声做动态渐变/溶解边缘；GUI 调 uniform。
- 验收：能解释 vertex/fragment 各自职责；能定位 shader 编译错误。

#### M12 后处理与渲染管线
- 目标：理解离屏渲染、composer 链和全屏后期。
- 关键 API：`EffectComposer`、`RenderPass`、`UnrealBloomPass`、`ShaderPass`、`OutputPass`、`composer.setSize`。
- 练习：`PostFX` —— 基础场景 + Bloom + 自定义暗角 shader，可开关对比。
- 验收：能解释为什么后处理会改变颜色空间处理顺序；能处理 composer 的 resize。

### 阶段 D：综合

#### M13 综合项目
- 目标：把前面模块组合成一个完整作品，并做性能/交互/视觉验收。
- 选题（三选一）：
  1. 产品配置器（模型切换 + 材质 + 环境光 + 截图）
  2. 3D 数据可视化（粒子/实例化 + 拾取 + 动画过渡）
  3. 小型场景游戏（角色移动 + 碰撞简化 + 相机跟随）
- 验收：
  - [ ] 首屏 < 3s（本地），移动端可交互
  - [ ] 稳定 60fps（桌面）/ 30fps（中端移动）
  - [ ] 无资源泄漏（连续切换 20 次）
  - [ ] 有 README + 笔记 + 可复现的演示路径

## 小册章节映射

小册共 **300 节**，完整目录见 [BOOK-CATALOG.md](./BOOK-CATALOG.md)。下面只列与模块强相关的“精读优先”章节，其余项目章节按需选读。

| 模块 | 小册章节 | 备注 |
| --- | --- | --- |
| M00 工程基线 | 1 开篇词、2 实战列表、4 第一个 3D 场景、5 dat.gui 可视化调试 | 4/5 已缓存；对应当前 `/cube` |
| M01 渲染三件套与循环 | 4、6 深入理解透视相机和视椎体、19 场景遍历和世界坐标 | 6 解释 fov/aspect/near/far；19 建立世界坐标 |
| M02 几何体与变换 | 7 BufferGeometry、8 点/线/网格模型、12 各种曲线、14 按规律生成几何体、44 改变顶点的变形动画 | 7/8/12 精读；14/44 选读 |
| M03 材质 | 10 材质颜色和纹理、22 顶点法线和反射、23 自定义顶点颜色、39 几何体材质共用、61–66 PBR/MatCap | 10/22/23 精读；PBR 留到阶段 C |
| M04 光照与阴影 | 20、21 各种灯光和 Helper、22 顶点法线、31 正投影相机和三种灯光的阴影 | 20/21/31 精读 |
| M05 纹理与颜色 | 10、11 UV 坐标和 UV 动画、16 无限时空隧道、51 Canvas 纹理、67 HDR、77 贴花 | 10/11/51 精读 |
| M06 相机与控制器 | 6、31、32 OrbitControls、75 各种 Controls、131–135 拖拽旋转控制器 | 6/32 精读；131–135 选读 |
| M07 场景图与动画 | 19、40–43 Tween/关键帧/入场动画、44–46 变形/骨骼、47 GSAP、153–154 骨骼重定向 | 19/42 精读 |
| M08 模型加载 | 25 加载外部模型、26 GLTF 三种结构、27 gltf-pipeline、28 Draco、29–30 包围盒、64 Blender | 25–30 精读，是模型线的基础 |
| M09 交互与拾取 | 33 射线与点击选中、131–135 控制器、178 地图标注 | 33 精读 |
| M10 性能与粒子 | 28 Draco、39 共用、155–164 粒子、282–287 点云/表面采样 | 28/155 精读；点云按需 |
| M11 Shader | 288–292（uniform/UV、纹理采样与噪声、顶点/光照/裁剪、后期管线、云彩） | 全部精读，放在基础之后 |
| M12 后处理 | 34 后期处理与描边发光、35 各种后期处理效果 | 34 精读 |
| M13 综合项目 | 见下方项目线 | 选一条做完整验收 |

## 项目线（基础之后四选一）

| 方向 | 小册章节 | 适合 |
| --- | --- | --- |
| A 编辑器 / 产品配置 | 97–135、250–281、288–292 | 想做可视化编辑器、配置器、画廊 |
| B 开放世界 / 游戏 | 140–176、192–249 | 想做场景游戏、物理、角色漫游 |
| C 地图 / 数据可视化 | 177–190、282–287 | 想做地图、地球、点云、数据大屏 |
| D 渲染进阶 | 61–69、288–292 | 想做 PBR、材质、Shader、后处理 |

辅助专题：

- 动画/骨骼：40–47、153–154
- 音频/视频/截图：57–60、80
- 工具与编辑器：80–94、191
- 数学 API：95–96、136–138
- React 集成：76、139
- 物理引擎：140–152
- Cesium / VR：293–300

## 建议阅读顺序

1. **基础核心（1–33）**：M01–M09，边读边做 demo，不跳。
2. **进阶专题（34–60）**：后处理、Sprite、动画、PBR 入门、音频。
3. **材质与编辑器（61–96）**：PBR/MatCap/HDR、镜面、保存图片视频、Editor 实战。
4. **广度专题（136–190）**：数学 API、R3F、物理、粒子、地图/地球。
5. **项目线（191–300）**：按目标选 A/B/C/D，不再线性通读。

## 当前定位

- M00 已完成；M01 进行中：第 4 节《第一个 3D 场景》、第 5 节《dat.gui 可视化调试》、第 6 节《深入理解透视相机和视椎体》已学完并完成练习复盘（含 CameraHelper 移动矩阵修复）。
- 现有 demo：`/cube`（Scene/Camera/Renderer + GUI）、`/camera-frustum`（CameraHelper + 双相机）。
- 笔记：[001](./notes/001-第一个3D场景.md)、[002](./notes/002-dat-gui可视化调试.md)、[003](./notes/003-透视相机与视椎体.md)。
- 下一节：**第 7 节《BufferGeometry：顶点生成各种几何体》**，进入 M02；然后第 8 节点/线/网格模型。
- 已缓存：介绍、4、5、6、300，正文缓存永久有效；按学习进度 `read N` 按需缓存。
- 不要跳到 shader；先把 M01/M02 的坐标系与几何体打牢。

## 资料优先级

1. 小册对应章节（讲解与路线）
2. three 官方文档与 examples（`node_modules/three/examples/`，可本地跑）
3. three 源码（`node_modules/three/src/`，遇到行为疑问时看）
4. 社区文章（只作补充，注意版本时效）
