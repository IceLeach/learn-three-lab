export default [
  {
    path: '/',
    component: '@/layouts/GlobalLayout',
    routes: [
      { path: '/', component: './Guide' },
      { path: '/cube', component: './Cube' },
      { path: '/camera-frustum', component: './CameraFrustum' },
      { path: '/geometry-basics', component: './GeometryBasics' },
      { path: '/points-lines-mesh', component: './PointsLinesMesh' },
      { path: '/mountain-terrain', component: './MountainTerrain' },
    ],
  },
];
