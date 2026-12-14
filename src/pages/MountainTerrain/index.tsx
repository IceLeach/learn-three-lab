import React, { useEffect, useRef } from 'react';
import {
  AxesHelper,
  Color,
  Clock,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import { createNoise2D } from 'simplex-noise';
import ThreePage from '@/components/ThreePage';

/**
 * 第 9 节：实战：随机山脉地形
 *
 * 思路：
 *   1. PlaneGeometry 分 100×100 段，得到大量顶点；
 *   2. 用 simplex-noise 根据顶点的 x/y 算出连续的高度 z；
 *   3. 把 z 写回 position 属性，再绕 x 轴旋转 -90°，平面就立起来变成地形；
 *   4. 可选：用 sin(时间 + x) 给每个顶点叠加起伏。
 *
 * 注意：这里用 MeshBasicMaterial 线框，专注看顶点形变；
 * 如果换成受光材质，还需要重新计算法线，后面再补。
 */
const MountainTerrain: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new Scene();
    scene.background = new Color('#0b0d12');

    // 300 × 300 的地形，100 × 100 段
    const SEGMENTS = 100;
    const geometry = new PlaneGeometry(300, 300, SEGMENTS, SEGMENTS);

    // PlaneGeometry 默认在 XY 平面，绕 x 轴 -90° 后变成 XZ 平面（水平地面）
    const mesh = new Mesh(
      geometry,
      new MeshBasicMaterial({
        color: new Color('orange'),
        wireframe: true,
      }),
    );
    mesh.rotateX(-Math.PI / 2);
    scene.add(mesh);

    const axesHelper = new AxesHelper(200);
    scene.add(axesHelper);

    const camera = new PerspectiveCamera(60, 1, 1, 10000);
    camera.position.set(300, 260, 360);
    camera.lookAt(0, 0, 0);

    const renderer = new WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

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

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 0, 0);
    controls.update();

    // 噪音函数：同样的 x/y 总是得到同样的值，而且相邻位置的值是连续的
    const noise2D = createNoise2D();
    const positions = geometry.attributes.position;

    const params = {
      noiseScale: 100,
      amplitude: 50,
      animate: false,
      autoRotate: false,
      wireframe: true,
      color: '#ff8c00',
    };

    const material = mesh.material as MeshBasicMaterial;

    // 根据噪音重新计算每个顶点的高度
    const applyTerrain = (time: number) => {
      for (let i = 0; i < positions.count; i += 1) {
        const x = positions.getX(i);
        const y = positions.getY(i);

        // 噪音返回 -1..1，乘以 amplitude 得到起伏高度
        let z = noise2D(x / params.noiseScale, y / params.noiseScale) * params.amplitude;

        // 动画：给每个顶点叠加一个随时间和 x 变化的 sin 波
        if (params.animate) {
          z += Math.sin(time * 1.5 + x * 0.05) * 10;
        }

        positions.setZ(i, z);
      }

      // 告诉 GPU：顶点数据变了，需要重新上传
      positions.needsUpdate = true;
    };

    applyTerrain(0);

    // GUI
    const gui = new GUI({ title: '山脉地形' });
    const info = {
      vertices: positions.count,
      triangles: geometry.index ? geometry.index.count / 3 : positions.count / 3,
    };
    gui.add(info, 'vertices').name('顶点数').disable();
    gui.add(info, 'triangles').name('三角形数').disable();

    gui
      .add(params, 'noiseScale', 20, 300, 10)
      .name('噪声缩放')
      .onChange(() => applyTerrain(0));
    gui
      .add(params, 'amplitude', 0, 150, 5)
      .name('高度')
      .onChange(() => applyTerrain(0));
    gui.add(params, 'animate').name('起伏动画');
    gui.add(params, 'autoRotate').name('自动旋转');
    gui.add(params, 'wireframe').name('线框').onChange((value: boolean) => {
      material.wireframe = value;
    });
    gui.addColor(params, 'color').name('颜色').onChange((value: string) => {
      material.color.set(value);
    });

    const displayFolder = gui.addFolder('显示');
    displayFolder.add(axesHelper, 'visible').name('显示坐标轴');

    const reset = () => {
      params.noiseScale = 100;
      params.amplitude = 50;
      params.animate = false;
      params.autoRotate = false;
      params.wireframe = true;
      params.color = '#ff8c00';

      material.wireframe = true;
      material.color.set('#ff8c00');
      mesh.rotation.set(0, 0, 0);
      mesh.rotateX(-Math.PI / 2);
      axesHelper.visible = true;

      camera.position.set(300, 260, 360);
      controls.target.set(0, 0, 0);
      controls.update();

      applyTerrain(0);
      gui.controllersRecursive().forEach((controller) => controller.updateDisplay());
    };
    gui.add({ reset }, 'reset').name('重置');

    // 渲染循环
    const clock = new Clock();
    let frameId = 0;
    const render = () => {
      frameId = requestAnimationFrame(render);
      const delta = clock.getDelta();
      const elapsed = clock.elapsedTime;

      if (params.animate) applyTerrain(elapsed);
      if (params.autoRotate) mesh.rotation.y += delta * 0.15;

      controls.update();
      renderer.render(scene, camera);
    };
    render();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      gui.destroy();
      controls.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return <ThreePage ref={containerRef} />;
};

export default MountainTerrain;
