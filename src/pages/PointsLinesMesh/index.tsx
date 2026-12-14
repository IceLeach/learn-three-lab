import React, { useEffect, useRef } from 'react';
import {
  AxesHelper,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  FrontSide,
  Line,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import ThreePage from '@/components/ThreePage';

/**
 * 第 8 节：点模型、线模型、网格模型
 *
 * 同一份 4 个顶点的数据，可以有不同的“画法”：
 *   Points       每个顶点画一个点
 *   Line         按顺序把顶点连成折线（4 个点 = 3 条线段）
 *   LineLoop     和 Line 一样，但首尾相连（4 个点 = 4 条线段）
 *   LineSegments 每 2 个顶点一组，画独立线段（4 个点 = 2 条线段）
 *   Mesh         每 3 个顶点组成三角形（需要索引，2 个三角形）
 *
 * 几何体只是数据，渲染成点/线/面由对象类型和材质决定。
 */
const PointsLinesMesh: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new Scene();
    scene.background = new Color('#0b0d12');

    const axesHelper = new AxesHelper(150);
    scene.add(axesHelper);

    // 四个顶点组成一个居中的正方形；点/线用不带索引的几何体
    const quadVertices = [
      -50, -50, 0,
      50, -50, 0,
      50, 50, 0,
      -50, 50, 0,
      -50, -50, 50,
      50, -50, 50,
    ];

    const lineGeometry = new BufferGeometry();
    lineGeometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(quadVertices), 3),
    );

    // Mesh 需要三角形，所以额外提供索引：0-1-2 和 0-2-3
    const meshGeometry = new BufferGeometry();
    meshGeometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(quadVertices), 3),
    );
    meshGeometry.setIndex(
      new BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1),
    );

    // 五种“画法”，共用同一份顶点数据
    const pointsMaterial = new PointsMaterial({
      color: new Color('orange'),
      size: 10,
    });
    const points = new Points(lineGeometry, pointsMaterial);

    const lineMaterial = new LineBasicMaterial({ color: '#4cc9f0' });
    const line = new Line(lineGeometry, lineMaterial);

    const loopMaterial = new LineBasicMaterial({ color: '#06d6a0' });
    const lineLoop = new LineLoop(lineGeometry, loopMaterial);

    const segmentsMaterial = new LineBasicMaterial({ color: '#ffd166' });
    const lineSegments = new LineSegments(lineGeometry, segmentsMaterial);

    const meshMaterial = new MeshBasicMaterial({
      color: new Color('orange'),
      side: FrontSide,
    });
    const mesh = new Mesh(meshGeometry, meshMaterial);

    const planeGeometry = new PlaneGeometry(100, 100, 2, 3);
    const planeMesh = new Mesh(planeGeometry, meshMaterial);

    scene.add(points, line, lineLoop, lineSegments, mesh, planeMesh);

    // 相机
    const camera = new PerspectiveCamera(60, 1, 1, 1000);
    camera.position.set(180, 160, 220);
    camera.lookAt(0, 0, 0);

    // 渲染器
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

    // GUI
    const MODES = ['Points', 'Line', 'LineLoop', 'LineSegments', 'Mesh', 'PlaneMesh'] as const;
    type Mode = (typeof MODES)[number];

    const objects: Record<Mode, Points | Line | LineLoop | LineSegments | Mesh> = {
      Points: points,
      Line: line,
      LineLoop: lineLoop,
      LineSegments: lineSegments,
      Mesh: mesh,
      PlaneMesh: planeMesh,
    };

    const infoMap: Record<Mode, string> = {
      Points: '6 个点',
      Line: '5 条线段（折线）',
      LineLoop: '6 条线段（闭合）',
      LineSegments: '3 条线段（每 2 点一组）',
      Mesh: '2 个三角形',
      PlaneMesh: '12 个三角形',
    };

    const settings = { mode: 'Points' as Mode };
    const info = { primitive: infoMap.Points };

    const gui = new GUI({ title: '点 / 线 / 网格' });
    const infoController = gui.add(info, 'primitive').name('图元').disable();

    const setMode = (mode: Mode) => {
      for (const [name, object] of Object.entries(objects)) {
        object.visible = name === mode;
      }
      info.primitive = infoMap[mode];
      infoController.updateDisplay();
    };

    gui
      .add(settings, 'mode', MODES)
      .name('渲染方式')
      .onChange((mode: Mode) => setMode(mode));

    gui.add(pointsMaterial, 'size', 1, 30, 1).name('点大小');
    gui.add(meshMaterial, 'wireframe').name('线框（Mesh）');
    gui
      .add(meshMaterial, 'side', {
        '正面 FrontSide': FrontSide,
        '双面 DoubleSide': DoubleSide,
        '背面 BackSide': BackSide,
      })
      .name('面剔除（Mesh）');

    const displayFolder = gui.addFolder('显示');
    displayFolder.add(axesHelper, 'visible').name('显示坐标轴');

    const reset = () => {
      settings.mode = 'Points';
      setMode('Points');
      pointsMaterial.size = 10;
      meshMaterial.wireframe = false;
      meshMaterial.side = FrontSide;
      axesHelper.visible = true;
      camera.position.set(180, 160, 220);
      controls.target.set(0, 0, 0);
      controls.update();
      gui.controllersRecursive().forEach((controller) => controller.updateDisplay());
    };
    gui.add({ reset }, 'reset').name('重置');

    // 默认显示点模型
    setMode('Points');

    let frameId = 0;
    const render = () => {
      frameId = requestAnimationFrame(render);
      controls.update();
      renderer.render(scene, camera);
    };
    render();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      gui.destroy();
      controls.dispose();
      lineGeometry.dispose();
      meshGeometry.dispose();
      planeGeometry.dispose();
      pointsMaterial.dispose();
      lineMaterial.dispose();
      loopMaterial.dispose();
      segmentsMaterial.dispose();
      meshMaterial.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return <ThreePage ref={containerRef} />;
};

export default PointsLinesMesh;
