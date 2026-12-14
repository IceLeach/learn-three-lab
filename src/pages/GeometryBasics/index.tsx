import React, { useEffect, useRef } from 'react';
import {
  AxesHelper,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import ThreePage from '@/components/ThreePage';

/**
 * 第 7 节：BufferGeometry，用顶点生成几何体
 *
 * 四边形练习：4 个角 + 1 个中心点，拆成 4 个三角形。
 * 有两种存法：
 *   1. 索引：5 个顶点 + 12 个索引（复用 4 个角点和中心点）
 *   2. 不索引：12 个顶点（4 个三角形各存一份，重复 8 个顶点）
 *
 * 两种写法的渲染结果完全一样，区别在显存和数据组织。
 */
const GeometryBasics: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new Scene();
    scene.background = new Color('#0b0d12');

    // 坐标轴：红 x / 绿 y / 蓝 z
    const axesHelper = new AxesHelper(150);
    scene.add(axesHelper);

    // 顶点坐标：每 3 个数字是一个点 (x, y, z)
    // 逆时针顺序（从 +z 看）是正面，这也是默认的正面方向。
    const indexedGeometry = new BufferGeometry();
    indexedGeometry.setAttribute(
      'position',
      new BufferAttribute(
        new Float32Array([
          0, 0, 0,
          100, 0, 0,
          100, 100, 0,
          0, 100, 0,
          50, 50, 0,
        ]),
        3,
      ),
    );
    // 每 3 个索引组成一个三角形：4 个三角形共享中心点 4
    indexedGeometry.setIndex(
      new BufferAttribute(new Uint16Array([
        0, 1, 4,
        1, 2, 4,
        2, 3, 4,
        3, 0, 4,
      ]), 1),
    );

    // 不用索引的版本：4 个三角形各写 3 个顶点，共 12 个（重复 8 个）
    const expandedGeometry = new BufferGeometry();
    expandedGeometry.setAttribute(
      'position',
      new BufferAttribute(
        new Float32Array([
          0, 0, 0,
          100, 0, 0,
          50, 50, 0,

          100, 0, 0,
          100, 100, 0,
          50, 50, 0,

          100, 100, 0,
          0, 100, 0,
          50, 50, 0,

          0, 100, 0,
          0, 0, 0,
          50, 50, 0,
        ]),
        3,
      ),
    );

    // MeshBasicMaterial 不受灯光影响，适合先专注看几何结构
    const material = new MeshBasicMaterial({
      color: new Color('orange'),
      side: DoubleSide,
    });
    const mesh = new Mesh(indexedGeometry, material);
    scene.add(mesh);

    // 相机：从斜上方看这个 0..100 的四边形
    const camera = new PerspectiveCamera(60, 1, 1, 1000);
    camera.position.set(180, 160, 220);
    camera.lookAt(50, 50, 0);

    // 渲染器
    const renderer = new WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    // 尺寸自适应
    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    // 轨道控制器
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(50, 50, 0);
    controls.update();

    // 调试面板
    const gui = new GUI({ title: 'BufferGeometry 调试' });

    const settings = { useIndex: true };
    const info = { vertices: 5, indices: 12 };
    const vertexController = gui.add(info, 'vertices').name('顶点数').disable();
    const indexController = gui.add(info, 'indices').name('索引数（0=无）').disable();

    const updateInfo = () => {
      info.vertices = settings.useIndex ? 5 : 12;
      info.indices = settings.useIndex ? 12 : 0;
      vertexController.updateDisplay();
      indexController.updateDisplay();
    };

    gui
      .add(settings, 'useIndex')
      .name('使用索引')
      .onChange((useIndex) => {
        // 两种 geometry 都提前创建好，这里只切换引用
        mesh.geometry = useIndex ? indexedGeometry : expandedGeometry;
        updateInfo();
      });

    gui.add(material, 'wireframe').name('线框');
    gui.addColor(material, 'color').name('颜色');

    const displayFolder = gui.addFolder('显示');
    displayFolder.add(axesHelper, 'visible').name('显示坐标轴');

    const reset = () => {
      settings.useIndex = true;
      mesh.geometry = indexedGeometry;
      material.wireframe = false;
      material.color.set('orange');
      axesHelper.visible = true;
      camera.position.set(180, 160, 220);
      controls.target.set(50, 50, 0);
      controls.update();
      updateInfo();
      gui.controllersRecursive().forEach((controller) => controller.updateDisplay());
    };
    gui.add({ reset }, 'reset').name('重置');

    // 渲染循环
    let frameId = 0;
    const render = () => {
      frameId = requestAnimationFrame(render);
      controls.update();
      renderer.render(scene, camera);
    };
    render();

    // 清理
    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      gui.destroy();
      controls.dispose();
      indexedGeometry.dispose();
      expandedGeometry.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return <ThreePage ref={containerRef} />;
};

export default GeometryBasics;
