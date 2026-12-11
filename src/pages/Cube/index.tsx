import React, { useEffect, useRef } from 'react';
import {
  AxesHelper,
  BoxGeometry,
  Color,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  PointLight,
  Scene,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import ThreePage from '@/components/ThreePage';

/**
 * 第 4 节：第一个 3D 场景
 *
 * Three.js 的核心分工：
 *   Scene    场景：管理所有物体，最终是一棵树
 *   Mesh     物体：几何体 Geometry + 材质 Material
 *   Camera   相机：决定从哪个角度、以多大视野观察
 *   Light    灯光：照亮物体，产生明暗
 *   Renderer 渲染器：把 Scene + Camera 渲染成 canvas
 *
 * 本节对应小册的静态渲染 + AxesHelper + OrbitControls + 渲染循环。
 * dat.gui 调试面板留到第 5 节再加。
 */
const Cube: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. 场景：可以理解为 3D 世界的根节点
    const scene = new Scene();
    scene.background = new Color('#0b0d12');

    // 2. 物体：立方体 = BoxGeometry（形状）+ MeshLambertMaterial（漫反射材质）
    //    单位与相机/灯光保持一致即可，小册里用 100 作为边长，便于观察坐标轴。
    const geometry = new BoxGeometry(100, 100, 100);
    const material = new MeshLambertMaterial({ color: 'orange' });
    const mesh = new Mesh(geometry, material);
    mesh.position.set(0, 0, 0);
    scene.add(mesh);

    // 3. 坐标轴：红 = x，绿 = y，蓝 = z；参数是轴的长度
    const axesHelper = new AxesHelper(200);
    scene.add(axesHelper);

    // 4. 灯光：点光源像一个灯泡，从 (80, 80, 80) 照向原点
    //    three r155+ 使用物理光照单位，所以 intensity 数值需要比较大。
    const pointLight = new PointLight(0xffffff, 10000);
    pointLight.position.set(80, 80, 80);
    scene.add(pointLight);

    // 5. 相机：透视相机
    //    fov=60           垂直视野角度，决定“看多宽”
    //    aspect=宽/高      先占位，等容器尺寸确定后由 resize 更新
    //    near/far=1/1000  近裁剪面/远裁剪面，超出这个范围的物体不渲染
    //    相机放在 (200, 200, 200)，看向原点，形成一个斜 45° 的观察角度
    const camera = new PerspectiveCamera(60, 1, 1, 1000);
    camera.position.set(200, 200, 200);
    camera.lookAt(0, 0, 0);

    // 6. 渲染器：负责把场景画到 canvas 上
    const renderer = new WebGLRenderer({ antialias: true });
    // 高分屏最多按 2 倍像素比渲染，兼顾清晰度和性能
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    // 7. 尺寸自适应：容器变化时同步渲染尺寸和相机宽高比
    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      // 第三个参数 false：不改 canvas 的 CSS 尺寸，CSS 已经由 100% 控制
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // 改了相机的投影参数后必须更新投影矩阵，否则画面会被拉伸
      camera.updateProjectionMatrix();
    };
    resize();

    // 用 ResizeObserver 监听容器，比监听 window.resize 更准确（侧边栏、布局变化也能覆盖）
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    // 8. 轨道控制器：鼠标拖动旋转、滚轮缩放，内部监听 canvas 的 pointer/wheel 事件
    const controls = new OrbitControls(camera, canvas);
    controls.autoRotateSpeed = 1.5;

    // 9. 调试面板（第 5 节）：把“不知道设多少合适”的参数变成可拖拽的控件
    const gui = new GUI({ title: '调试面板' });

    const meshFolder = gui.addFolder('立方体');
    meshFolder.addColor(material, 'color').name('颜色');
    meshFolder.add(material, 'wireframe').name('线框');
    meshFolder.add(mesh.position, 'x').step(10).name('位置 x');
    meshFolder.add(mesh.position, 'y').step(10).name('位置 y');
    meshFolder.add(mesh.position, 'z').step(10).name('位置 z');

    const lightFolder = gui.addFolder('灯光');
    lightFolder.addColor(pointLight, 'color').name('颜色');
    lightFolder.add(pointLight, 'intensity', 0, 30000, 1000).name('强度');
    lightFolder.add(pointLight.position, 'x').step(10).name('位置 x');
    lightFolder.add(pointLight.position, 'y').step(10).name('位置 y');
    lightFolder.add(pointLight.position, 'z').step(10).name('位置 z');

    const cameraFolder = gui.addFolder('相机');
    cameraFolder
      .add(camera, 'fov', 20, 100, 1)
      .name('视野 fov')
      .onChange(() => camera.updateProjectionMatrix());
    cameraFolder.add(controls, 'autoRotate').name('自动旋转');

    // 场景显示控制：背景色用中间对象代理，方便 addColor 绑定
    const sceneFolder = gui.addFolder('场景');
    const backgroundState = { color: new Color('#0b0d12') };
    sceneFolder.add(axesHelper, 'visible').name('显示坐标轴');
    sceneFolder
      .addColor(backgroundState, 'color')
      .name('背景色')
      .onChange((color) => {
        scene.background = color;
      });

    // 重置：把 demo 恢复到初始状态，并同步刷新面板显示
    const resetScene = () => {
      material.color.set('orange');
      material.wireframe = false;
      mesh.position.set(0, 0, 0);

      pointLight.color.set(0xffffff);
      pointLight.intensity = 10000;
      pointLight.position.set(80, 80, 80);

      camera.fov = 60;
      camera.position.set(200, 200, 200);
      camera.updateProjectionMatrix();
      controls.target.set(0, 0, 0);
      controls.autoRotate = false;
      controls.update();

      axesHelper.visible = true;
      backgroundState.color.set('#0b0d12');
      scene.background = backgroundState.color;

      gui.controllersRecursive().forEach((controller) => controller.updateDisplay());
    };
    gui.add({ reset: resetScene }, 'reset').name('重置场景');

    // 10. 渲染循环：与显示器刷新率同步，每帧渲染一次
    let frameId = 0;
    const render = () => {
      frameId = requestAnimationFrame(render);
      controls.update();
      renderer.render(scene, camera);
    };
    render();

    // 11. 清理：React 卸载页面时释放 GPU 资源和事件监听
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

export default Cube;
