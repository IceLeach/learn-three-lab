# 004 BufferGeometry：顶点与索引

- 日期：2026-12-14
- 模块：M02
- 小册：第 7 节《BufferGeometry：顶点生成各种几何体》
- Demo：`/geometry-basics`（`src/pages/GeometryBasics/index.tsx`）
- 状态：✅ 完成

## 一句话总结

所有 `Mesh` 的几何体本质都是**顶点 + 三角形**；`BufferGeometry` 用 `position` 存顶点，用 `index` 存三角形顺序，索引的作用是复用重复顶点、节省显存。

![索引版：5 个顶点 + 12 个索引（4 个三角形）](./assets/004-buffer-geometry.png)

## 核心认知：网格 = 三角形

- `BoxGeometry`、`SphereGeometry`、`PlaneGeometry`……全部继承自 `BufferGeometry`；
- 它们最终都会变成一堆三角形；
- 复杂的外部模型（GLTF/OBJ）载入后也是三角形网格；
- 所以“自定义几何体”= 自己提供顶点和三角形。

`Points` / `Line` 不是三角形，但 `Mesh` 一定是。

## 两个核心属性

### 1. position：顶点坐标

```ts
const geometry = new BufferGeometry();

geometry.setAttribute(
  'position',
  new BufferAttribute(
    new Float32Array([
      0, 0, 0,
      100, 0, 0,
      100, 100, 0,
      0, 100, 0,
    ]),
    3, // itemSize：每 3 个数字一个顶点 (x, y, z)
  ),
);
```

- `Float32Array`：GPU 用浮点存坐标，所以不用普通 `number[]`；
- `BufferAttribute(array, itemSize)`：告诉 three 每几个数字组成一个属性；
- `geometry.attributes.position.count` = `array.length / 3`，本例是 4 个顶点。

### 2. index：三角形顺序

```ts
geometry.setIndex(
  new BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1),
);
```

- 每 **3 个索引**组成一个三角形；
- 本例：`0-1-2` 和 `0-2-3`，共用顶点 0 和 2；
- `Uint16Array` 最多存 65535，顶点更多时要用 `Uint32Array`；
- 索引的顺序决定正面朝向：从正面看是**逆时针**（CCW）时，默认视为正面。

## 索引 vs 不索引

同样一个四边形，两种存法：

| 方式 | position | index | 说明 |
| --- | --- | --- | --- |
| 不索引 | 6 个顶点 | 无 | 两个三角形各写 3 个顶点，重复 2 个 |
| 索引 | 4 个顶点 | 6 个索引 | 顶点复用，显存更省 |

不索引版本的数据：

```ts
new Float32Array([
  0, 0, 0,   100, 0, 0,   100, 100, 0,  // 三角形 1
  0, 0, 0,   100, 100, 0, 0, 100, 0,    // 三角形 2（前两个点重复）
]);
```

渲染结果完全一样，区别只在**数据组织**。几何体越大，索引节省越明显。

## 内置几何体到底存了什么

| 几何体 | position 顶点数 | index 索引数 | 三角形数 |
| --- | --- | --- | --- |
| `PlaneGeometry(100,100)` | 4 | 6 | 2 |
| `BoxGeometry(100,100,100)` | 24 | 36 | 12 |
| 自定义四边形（索引） | 4 | 6 | 2 |
| 自定义四边形（不索引） | 6 | 0 | 2 |

这里有一个容易误解的点：

- 立方体有 8 个**空间位置**，但 `BoxGeometry` 的 `position` 存的是 **24 个顶点**；
- 因为每个面需要自己的**法线**和 **UV**，同一个角在三个面上要存三份；
- 36 是**索引数**（12 个三角形 × 3），不是 position 顶点数。

小册里说“立方体 36 个顶点”，指的是“三角形展开后的顶点数”；实际 `geometry.attributes.position.count` 是 24。

可以在控制台验证：

```js
const g = mesh.geometry;
g.attributes.position.count; // 24
g.index.count;               // 36
g.attributes.position.array; // Float32Array
```

## 本项目的 demo

路由：`/geometry-basics`

- 用 `Float32Array` + `BufferAttribute` 手写一个居中的四边形（-50..50，位于 XY 平面）；
- 练习后扩展成 **4 个三角形**：4 个角 + 1 个中心点；
- 索引版：**5 个 position 顶点 + 12 个索引**（4 个三角形共享中心点）；
- 不索引版：**12 个 position 顶点**（4 个三角形各存一份）；
- GUI：
  - 顶点数 / 索引数（只读，随切换更新：`5 / 12` 与 `12 / 0`）；
  - 使用索引：切换两份 geometry；
  - 线框：看清 4 个三角形；
  - 颜色、坐标轴、重置。

不索引 + 线框时，能看到 12 个顶点、0 个索引，4 个三角形由重复顶点拼成：

![不索引 + 线框：12 个顶点、0 索引](./assets/004-wireframe.png)

> 上面的“索引 vs 不索引”表格用 2 个三角形做最小示例；demo 是练习后的 4 三角形版本，原理相同。

## 关键 API

| API | 作用 | 注意 |
| --- | --- | --- |
| `new BufferGeometry()` | 空几何体 | 需要自己填属性 |
| `setAttribute(name, attr)` | 设置顶点属性 | 常写 `position` / `normal` / `uv` |
| `setIndex(attr)` | 设置索引 | 3 个一组 |
| `new BufferAttribute(array, itemSize)` | 封装顶点数据 | position 的 itemSize 是 3 |
| `geometry.dispose()` | 释放 GPU 资源 | 卸载时必须调用 |
| `MeshBasicMaterial` | 不受光材质 | 适合观察几何结构 |
| `material.wireframe` | 线框模式 | 看清三角形划分 |

## 踩坑

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 只显示半个面/形状不对 | 索引顺序错，或顶点顺序不构成三角形 | 按逆时针检查索引 |
| 索引数不是 3 的倍数 | 少写/多写索引 | 每 3 个索引一个三角形 |
| 顶点数对不上 | position 顶点数 ≠ 索引数 | 分开看 `attributes.position.count` 和 `index.count` |
| 大模型索引溢出 | `Uint16Array` 上限 65535 | 改用 `Uint32Array` |
| Lambert/Standard 全黑 | 没有 normal，或没有灯光 | 先用 `MeshBasicMaterial` 验证几何，再补 normal |
| 从背面看不见 | 默认背面剔除 | 设 `side: DoubleSide` 或修正正面朝向 |

## 自测

1. `position` 的 `itemSize` 为什么是 3？
2. 一个四边形用索引存，最少需要几个顶点、几个索引？
3. 不索引时为什么会有重复顶点？
4. `BoxGeometry` 的 24 个顶点和 8 个角是什么关系？
5. `geometry.index.count` 和 `geometry.attributes.position.count` 分别代表什么？
6. 为什么 `MeshBasicMaterial` 不需要灯光，而 `MeshLambertMaterial` 需要？
7. 索引顺序和“正面/背面”有什么关系？

## 动手练习

- [ ] 把四边形改成三角形（3 个顶点、3 个索引），确认能正常显示。
- [ ] 用 5 个顶点（中心点 + 4 个角）把四边形拆成 4 个三角形，写出索引。
- [ ] 切换“使用索引”，观察顶点数从 4 变 6、索引数从 6 变 0。
- [ ] 打开线框，确认四边形确实由 2 个三角形组成。
- [ ] 在控制台打印 `PlaneGeometry` 和 `BoxGeometry` 的 position/index 数量，对照上面的表。
- [ ] 把 `Uint16Array` 换成普通数组试试，看看 `BufferAttribute` 是否接受。
- [ ] 给四边形加一个 `normal` 属性，换成 `MeshLambertMaterial` + 点光源，让它有明暗。

## 完成标准

- [ ] 能解释“顶点 → 三角形 → 几何体”的关系。
- [ ] 能独立写出索引版和不索引版的四边形。
- [ ] 能解释 BoxGeometry 为什么是 24 个 position 顶点而不是 8 个。
- [ ] 完成上面的练习，尤其是 5 顶点拆 4 个三角形。
- [ ] `npm run typecheck` 通过。

## 下一节

第 8 节《点模型、线模型、网格模型》：

- 同一份顶点数据，分别用 `Points`、`LineSegments`、`Mesh` 渲染；
- 理解点大小、线宽、绘制模式；
- 这会把“几何体”和“如何画”彻底分开。

## 参考

- 小册：`npm run docs -- read 7`
- 原文链接：https://juejin.cn/book/7481132169944498226/section/7481525157450743835
- 官方文档：
  - [BufferGeometry](https://threejs.org/docs/#api/en/core/BufferGeometry)
  - [BufferAttribute](https://threejs.org/docs/#api/en/core/BufferAttribute)
  - [PlaneGeometry](https://threejs.org/docs/#api/en/geometries/PlaneGeometry)
  - [BoxGeometry](https://threejs.org/docs/#api/en/geometries/BoxGeometry)
