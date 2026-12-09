#!/usr/bin/env node
/**
 * 新建一个 Three.js 学习 demo：
 *   node tools/new-demo.mjs Shadows --title "阴影与光照"
 *
 * 会创建 src/pages/Shadows/index.tsx，并把路由和导航入口加好。
 * 生成的是一个“可长期演进”的基线：正确的尺寸监听、动画循环和资源释放。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const args = { _: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (!item.startsWith('--')) {
      args._.push(item);
      continue;
    }
    const key = item.slice(2);
    const next = argv[index + 1];
    if (next !== undefined && !next.startsWith('--')) {
      args[key] = next;
      index += 1;
    } else {
      args[key] = true;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const name = args._[0];

if (!name || name === 'help' || args.help) {
  console.log(`用法：node tools/new-demo.mjs <PascalName> [--title "标题"] [--route /path]

示例：
  node tools/new-demo.mjs Shadows --title "光照与阴影"
  node tools/new-demo.mjs TextureDemo --title "纹理入门" --route /texture

选项：
  --title <文字>   导航和页面标题，默认使用组件名
  --route <路径>   路由，默认由组件名转 kebab-case
  --no-route       只创建页面，不修改路由和导航
  --force          覆盖已存在的页面文件
`);
  process.exit(0);
}

if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) {
  console.error('✗ 组件名必须是 PascalCase（例如 ShadowDemo）。');
  process.exit(1);
}

const kebab = name
  .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
  .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
  .toLowerCase();
const routeRaw = String(args.route || `/${kebab}`);
const route = routeRaw.startsWith('/') ? routeRaw : `/${routeRaw}`;
const title = String(args.title || name);
const noRoute = Boolean(args['no-route']);
const force = Boolean(args.force);

const pageDir = path.join(ROOT, 'src', 'pages', name);
const pageFile = path.join(pageDir, 'index.tsx');

if (fs.existsSync(pageFile) && !force) {
  console.error(`✗ ${path.relative(ROOT, pageFile)} 已存在。加 --force 覆盖。`);
  process.exit(1);
}

const template = `import React, { useEffect, useRef } from 'react';
import {
  AmbientLight,
  BoxGeometry,
  Clock,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import ThreePage from '@/components/ThreePage';

const ${name}: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. 场景 / 相机 / 渲染器
    const scene = new Scene();
    const camera = new PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.set(3, 3, 5);

    const renderer = new WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // 2. 控制器
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // 3. 物体
    const geometry = new BoxGeometry(1, 1, 1);
    const material = new MeshStandardMaterial({ color: 'orange' });
    const mesh = new Mesh(geometry, material);
    scene.add(mesh);

    // 4. 灯光
    const ambientLight = new AmbientLight('#ffffff', 1);
    scene.add(ambientLight);
    const directionalLight = new DirectionalLight('#ffffff', 2);
    directionalLight.position.set(3, 5, 4);
    scene.add(directionalLight);

    // 5. 尺寸自适应（ThreePage 容器铺满父级，ResizeObserver 比 window.resize 更可靠）
    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    // 6. 动画循环
    const clock = new Clock();
    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      mesh.rotation.y += delta * 0.6;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 7. 清理：React 卸载时释放 GPU 资源和监听器
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      controls.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <ThreePage ref={containerRef} />;
};

export default ${name};
`;

fs.mkdirSync(pageDir, { recursive: true });
fs.writeFileSync(pageFile, template, 'utf8');
console.log(`✓ 已创建 ${path.relative(ROOT, pageFile)}`);

if (!noRoute) {
  const routesFile = path.join(ROOT, 'config', 'routes.ts');
  let routes = fs.readFileSync(routesFile, 'utf8');
  if (routes.includes(`component: './${name}'`)) {
    console.log(`· 路由已存在，跳过：${route}`);
  } else {
    const pattern = /(\n\s*)(routes:\s*\[)([\s\S]*?)(\n\s*\],\s*\n\s*\},\s*\n\];)/;
    if (!pattern.test(routes)) {
      console.error('✗ 无法识别 config/routes.ts 结构，请手动添加路由。');
      process.exit(1);
    }
    routes = routes.replace(pattern, (_match, gap, open, body, tail) => {
      const entry = `\n      { path: '${route}', component: './${name}' },`;
      return `${gap}${open}${body}${entry}${tail}`;
    });
    fs.writeFileSync(routesFile, routes, 'utf8');
    console.log(`✓ 已添加路由 ${route} -> ./${name}`);
  }

  const guideFile = path.join(ROOT, 'src', 'pages', 'Guide', 'index.tsx');
  let guide = fs.readFileSync(guideFile, 'utf8');
  if (guide.includes(`to='${route}'`) || guide.includes(`to="${route}"`)) {
    console.log('· 导航入口已存在，跳过。');
  } else {
    const listPattern = /(\s*)<ul>([\s\S]*?)<\/ul>/;
    if (!listPattern.test(guide)) {
      console.error('✗ 无法识别 Guide/index.tsx 的列表结构，请手动添加导航。');
      process.exit(1);
    }
    guide = guide.replace(listPattern, (_match, gap, body) => {
      const trimmedBody = body.replace(/\s*$/, '');
      const indent = gap.slice(gap.lastIndexOf('\n') + 1);
      return `${gap}<ul>${trimmedBody}\n${indent}  <li><Link to='${route}'>${title}</Link></li>\n${indent}</ul>`;
    });
    fs.writeFileSync(guideFile, guide, 'utf8');
    console.log(`✓ 已添加导航「${title}」`);
  }
}

console.log(`
下一步：
  1. npm run start
  2. 打开 http://localhost:8000${route}
  3. 学完后更新 memory/PROGRESS.md 和 memory/notes/ 下的章节笔记
`);
