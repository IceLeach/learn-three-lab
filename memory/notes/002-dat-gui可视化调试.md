# 002 dat.gui 可视化调试

- 日期：2026-12-10
- 模块：M01
- 小册：第 5 节《dat.gui 可视化调试》
- Demo：`/cube`（在 001 的基础上加 `lil-gui` 面板）
- 状态：✅ 完成

## 一句话总结

很多参数（颜色、位置、灯光强度、fov）事先并不知道设多少合适，`lil-gui` 把它们变成可拖拽的控件，**边看边调，调好后把数值抄回代码**。

![带调试面板的第一个 3D 场景](./assets/002-dat-gui.png)

## 为什么需要它

第 4 节的参数都是写死的：

```ts
mesh.position.set(0, 0, 0);
pointLight.position.set(80, 80, 80);
pointLight.intensity = 10000;
```

改一次、刷新一次，效率很低。调试面板把“改代码 → 刷新 → 看效果”变成“拖一下 → 立即看到”。

小册里叫 dat.gui，但 three 的 addons 里实际是 **lil-gui**（dat.gui 的现代替代品），API 基本一致。

## 引入方式

小册写法：

```js
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
```

本项目写法（默认导出也可以）：

```ts
import GUI from 'three/addons/libs/lil-gui.module.min.js';
```

这个模块同时有 `export default GUI` 和 `export class GUI`，两种 import 都能用。

## 最小用法

```ts
const gui = new GUI({ title: '调试面板' });

// 1. 颜色：直接绑定 material.color 这个 Color 对象
gui.addColor(material, 'color');

// 2. 数字：绑定对象上的属性，step 是步长
gui.add(mesh.position, 'x').step(10);

// 3. 布尔：自动变成 checkbox
gui.add(material, 'wireframe');

// 4. 分组：把控件按对象归类
const lightFolder = gui.addFolder('灯光');
lightFolder.add(pointLight, 'intensity').step(1000);

// 5. 函数：自动变成按钮
gui.add({ reset: () => { /* ... */ } }, 'reset').name('重置');
```

## 控件类型是怎么决定的？

`gui.add(obj, 'prop')` 内部根据 `typeof obj.prop` 自动选控件：

| 属性类型 | 控件 | 示例 |
| --- | --- | --- |
| `number` | 数字输入框 / 滑条 | `gui.add(pointLight, 'intensity')` |
| `boolean` | checkbox | `gui.add(material, 'wireframe')` |
| `string` | 文本输入框 | `gui.add(obj, 'name')` |
| `Color` | 颜色选择器（`addColor`） | `gui.addColor(material, 'color')` |
| 函数 | 按钮 | `gui.add(actions, 'reset')` |
| 数组 / 对象（第三参数） | 下拉 / 单选 | `gui.add(obj, 'mode', ['a', 'b'])` |

数字控件加 `min/max` 会从输入框变成滑条：

```ts
cameraFolder.add(camera, 'fov', 20, 100, 1);
// 等价于 .min(20).max(100).step(1)
```

## 本项目的面板结构

`src/pages/Cube/index.tsx` 里：

```
调试面板
├── 立方体
│   ├── 颜色（addColor）
│   ├── 线框（boolean）
│   └── 位置 x / y / z（number, step 10）
├── 灯光
│   ├── 颜色（addColor）
│   ├── 强度（number, 0–30000, step 1000）
│   └── 位置 x / y / z
├── 相机
│   ├── 视野 fov（20–100, onChange 更新投影矩阵）
│   └── 自动旋转（controls.autoRotate）
└── 重置场景（函数按钮）
```

### 为什么 fov 要加 onChange？

```ts
cameraFolder
  .add(camera, 'fov', 20, 100, 1)
  .onChange(() => camera.updateProjectionMatrix());
```

`fov` 是相机投影矩阵的输入。只改 `camera.fov` 而不调用 `updateProjectionMatrix()`，画面不会立刻按新视野重算。**任何改投影参数的控件都要接这一步。**

### 为什么重置后要 updateDisplay？

```ts
gui.controllersRecursive().forEach((controller) => controller.updateDisplay());
```

重置函数直接改了 `material.color`、`pointLight.intensity` 等对象属性，但这些修改绕过了 GUI 控件。控件的显示值不会自动知道对象变了，需要手动 `updateDisplay()` 同步，否则面板显示的还是旧值。

## 与小册的差异

| 小册 | 本项目 | 原因 |
| --- | --- | --- |
| `import { GUI }` | `import GUI` | 模块同时提供 named/default |
| 只加立方体/灯光 | 额外加相机 fov、线框、自动旋转、重置 | 把第 4 节练习里的 fov 观察做成可交互 |
| 页面不会卸载 | `cleanup` 里 `gui.destroy()` | React 路由切换会卸载，避免面板叠加 |

## 踩坑

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 切换路由后右上角出现多个面板 | GUI 挂到 `document.body`，没销毁 | cleanup 里 `gui.destroy()` |
| 拖动 fov 画面没变化 | 没更新投影矩阵 | `onChange(() => camera.updateProjectionMatrix())` |
| 代码里改了属性，面板显示没变 | 控件不知道外部修改 | `controller.updateDisplay()` |
| 数字只能输入不能拖 | 没设 min/max | `add(obj, 'prop', min, max, step)` |
| 颜色控件报错 | 绑定的不是 `Color` 对象 | 用 `addColor`，并绑定 `material.color` |
| 面板在移动端太宽 | 默认宽度 245 | `new GUI({ width: 200 })` 或自定义 CSS |

## 自测

1. `gui.add` 和 `gui.addColor` 的区别是什么？
2. `step(10)` 和 `min(0).max(100)` 分别控制什么？
3. 为什么改 `camera.fov` 后画面没有立刻变化？
4. 为什么重置后要调用 `updateDisplay()`？
5. 不调用 `gui.destroy()`，路由切换多次会发生什么？
6. `onChange` 和 `onFinishChange` 的使用场景有什么区别？

## 动手练习

- [ ] 拖动“视野 fov”，从 20 到 100，观察立方体在画面中的占比变化，和你第 4 节的结论对照。
- [ ] 勾选“自动旋转”，观察相机绕目标旋转；再取消。
- [ ] 勾选“线框”，观察 BoxGeometry 的三角面结构。
- [ ] 把灯光强度拖到 0，再拖到 30000，观察 Lambert 材质的明暗变化。
- [ ] 点击“重置场景”，确认所有控件和画面都回到初始状态。
- [ ] 给 `AxesHelper` 加一个“显示坐标轴”的 checkbox（提示：`gui.add(axesHelper, 'visible')`）。
- [ ] 给面板加一个“背景色”控件（提示：把 `scene.background` 换成一个 `Color` 对象再绑定，或用一个中间对象 + `onChange`）。

## 完成标准

- [ ] 能独立写出 `new GUI()` + `addFolder` + `addColor` + `add` + `step`。
- [ ] 能解释控件类型是如何由属性类型决定的。
- [ ] 能处理 `onChange` 和 `updateDisplay` 这两个“同步”问题。
- [ ] 完成上面的练习，并至少新增一个自己的控件。
- [ ] `npm run typecheck` 通过。

## 第 4 节练习复盘

你的三个回答基本正确，补三个更精确的点：

1. **fov 变大 → 立方体变小**：正确。更本质的原因是投影：同样大小的物体，屏幕尺寸大致正比于 `1 / tan(fov / 2)`。fov 越大，视锥体张角越大，同样距离下覆盖的垂直范围越大，立方体占画面的比例就越小。你说的“占比变小”是结果，不是原因。
2. **相机位置变化**：正确，但要注意 `lookAt(0,0,0)` 没变，变的是**观察方向和距离**。`(0,0,400)` 是在 +z 轴上正对立方体，看到的是正面，接近一个平面正方形，透视感消失；`(300,100,200)` 是斜侧视角，能看到多个面。距离从约 346 变成 400，立方体也会略小。
3. **删掉 PointLight 后全黑，Basic 材质纯橙**：正确。`MeshLambertMaterial` 的颜色 = 材质颜色 × 接收到的光照，没有灯就是 0（黑）；`MeshBasicMaterial` 不参与光照计算，直接输出材质颜色，所以是均匀的橙色，没有明暗，立体感会变弱。

## 下一节

第 6 节《深入理解透视相机和视椎体》：把 fov / aspect / near / far 讲透，解释为什么 fov 会影响“近大远小”的透视强度，以及视椎体怎么裁剪场景。

## 参考

- 小册：`npm run docs -- read 5`
- 原文链接：https://juejin.cn/book/7481132169944498226/section/7481511935393923082
- lil-gui 文档：https://lil-gui.georgealways.com/
- 本地类型：`node_modules/@types/three/examples/jsm/libs/lil-gui.module.min.d.ts`
