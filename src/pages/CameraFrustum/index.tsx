import React, { useEffect, useRef } from 'react';
import {
  AxesHelper,
  CameraHelper,
  Color,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import ThreePage from '@/components/ThreePage';

/**
 * 第 6 节：深入理解透视相机和视椎体
 *
 * 场景里有两台相机：
 *   1. camera       主相机：我们从它的视角观察整个场景
 *   2. debugCamera  被观察的相机：用 CameraHelper 把它的视椎体画成线框
 *
 * 调整 debugCamera 的 fov / aspect / near / far，观察线框视椎体的变化。
 * 注意：near/far 裁剪的是 debugCamera 看到的画面，
 * 主相机仍然能看到视椎体外面的坐标轴，这是正常的。
 */
const CameraFrustum: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new Scene();
    scene.background = new Color('#07090d');

    // 坐标轴：给视椎体一个空间参照
    const axesHelper = new AxesHelper(300);
    scene.add(axesHelper);

    // 主相机：站在场景外面观察视椎体
    const camera = new PerspectiveCamera(60, 1, 1, 2000);
    camera.position.set(320, 240, 380);
    camera.lookAt(0, 0, -120);

    // 被观察的相机：默认在原点，朝 -z 方向看
    const debugCamera = new PerspectiveCamera(20, 16 / 9, 100, 300);

    // CameraHelper 会把 debugCamera 的视椎体画成线框
    const cameraHelper = new CameraHelper(debugCamera);
    scene.add(cameraHelper);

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

    // 轨道控制器：从不同角度观察视椎体
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 0, -120);

    // 调试面板：改完相机参数后，必须同时更新投影矩阵和 helper
    const gui = new GUI({ title: '视椎体参数' });

    const updateFrustum = () => {
      if (debugCamera.near >= debugCamera.far) {
        debugCamera.far = debugCamera.near + 1;
        gui.controllersRecursive().forEach((controller) => controller.updateDisplay());
      }
      debugCamera.updateProjectionMatrix();
      // 相机不在场景里，renderer 不会帮它更新 matrixWorld；
      // CameraHelper 的 matrix 引用的是 camera.matrixWorld，所以要先手动更新相机矩阵，
      // 再强制 helper 重算 matrixWorld，位置变化才会反映到视椎体线框上。
      debugCamera.updateMatrixWorld();
      cameraHelper.updateMatrixWorld(true);
      cameraHelper.update();
    };

    const cameraFolder = gui.addFolder('debugCamera');
    cameraFolder.add(debugCamera, 'fov', 10, 120, 1).name('fov').onChange(updateFrustum);
    cameraFolder
      .add(debugCamera, 'aspect', { '16/9': 16 / 9, '4/3': 4 / 3, '1/1': 1 })
      .name('aspect')
      .onChange(updateFrustum);
    cameraFolder.add(debugCamera, 'near', 0.1, 250, 1).name('near').onChange(updateFrustum);
    cameraFolder.add(debugCamera, 'far', 300, 900, 10).name('far').onChange(updateFrustum);
    cameraFolder.add(debugCamera.position, 'z', -400, 0, 10).name('z').onChange(updateFrustum);

    const displayFolder = gui.addFolder('显示');
    displayFolder.add(cameraHelper, 'visible').name('显示视椎体');
    displayFolder.add(axesHelper, 'visible').name('显示坐标轴');

    const reset = () => {
      debugCamera.fov = 20;
      debugCamera.aspect = 16 / 9;
      debugCamera.near = 100;
      debugCamera.far = 300;
      debugCamera.position.z = 0;
      updateFrustum();

      camera.position.set(320, 240, 380);
      controls.target.set(0, 0, -120);
      controls.update();

      cameraHelper.visible = true;
      axesHelper.visible = true;
      gui.controllersRecursive().forEach((controller) => controller.updateDisplay());
    };
    gui.add({ reset }, 'reset').name('重置参数');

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
      cameraHelper.geometry.dispose();
      if (Array.isArray(cameraHelper.material)) {
        cameraHelper.material.forEach((material) => material.dispose());
      } else {
        cameraHelper.material.dispose();
      }
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return <ThreePage ref={containerRef} />;
};

export default CameraFrustum;
