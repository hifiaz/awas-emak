import * as THREE from 'three';
import { LANES } from './rules.js';

const palette = {
  road: 0x756b61, curb: 0xe9cf9f, sidewalk: 0xb4a480, wall: 0xefe2c2,
  terracotta: 0xc96e4d, coral: 0xe96d54, mint: 0x73aa95, teal: 0x1c6f6a,
  navy: 0x243e42, yellow: 0xf2be61, cream: 0xffedc8, leaf: 0x4c876b,
};
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, ...extra });
const materials = Object.fromEntries(Object.entries(palette).map(([key, color]) => [key, mat(color)]));

function box(parent, width, height, depth, x, y, z, material, rotation = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotation;
  parent.add(mesh);
  return mesh;
}
function ball(parent, radius, x, y, z, material, w = 12, h = 8) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, w, h), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, top, bottom, height, x, y, z, material, segments = 10) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, segments), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function house(parent, side, z, index) {
  const x = side * (9.1 + (index % 3) * 1.2);
  const height = 4.5 + (index % 4) * 0.9;
  const color = [materials.cream, materials.mint, materials.terracotta, materials.wall][index % 4];
  box(parent, 6, height, 8, x, height / 2 + 0.32, z, color);
  box(parent, 6.5, 0.35, 8.5, x, height + 0.44, z, materials.navy);
  box(parent, 1.45, 2.65, 0.12, x - side * 1.25, 1.65, z - 4.06, materials.navy);
  box(parent, 1.8, 1.55, 0.14, x + side * 1.15, 3.0, z - 4.07, materials.teal);
  box(parent, 0.1, 1.6, 0.17, x + side * 1.15, 3, z - 4.19, materials.cream);
  box(parent, 1.95, 0.34, 1.25, x + side * 1.15, 3.92, z - 4.65, materials.yellow);
  box(parent, 0.55, 0.34, 0.14, x - side * 1.2, 2.2, z - 4.18, materials.yellow);
  if (index % 2 === 0) {
    cylinder(parent, 0.42, 0.35, 0.62, side * 6.4, 0.38, z - 2.5, materials.terracotta);
    cylinder(parent, 0.6, 0.24, 1.2, side * 6.4, 1.17, z - 2.5, materials.leaf, 7);
  }
}

function makeTile(index) {
  const group = new THREE.Group();
  box(group, 11.8, 0.28, 26, 0, -0.2, 0, materials.road);
  for (const side of [-1, 1]) {
    box(group, 0.27, 0.2, 26, side * 6.02, 0.03, 0, materials.curb);
    box(group, 5.7, 0.18, 26, side * 8.95, -0.09, 0, materials.sidewalk);
    box(group, 0.16, 0.04, 26, side * 5.6, -0.035, 0, materials.cream);
    house(group, side, -6, index * 2 + (side + 1) / 2);
    house(group, side, 6, index * 2 + (side + 1) / 2 + 3);
    for (const dz of [-10, 9]) {
      cylinder(group, 0.09, 0.12, 5.8, side * 6.7, 2.9, dz, materials.navy, 7);
      ball(group, 0.34, side * 6.7, 5.9, dz, materials.yellow);
    }
  }
  for (const laneEdge of [-1.55, 1.55]) {
    for (let dz = -10; dz <= 10; dz += 5.5) box(group, 0.1, 0.02, 2.6, laneEdge, -0.045, dz, materials.cream);
  }
  for (let dz = -12; dz < 12; dz += 8) {
    box(group, 0.8, 0.012, 0.11, -4.6, -0.035, dz, materials.curb);
  }
  return group;
}

function makeEmak() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  root.rotation.y = Math.PI;
  root.scale.setScalar(1.18);
  const skin = mat(0xc68461), scarf = mat(0xef9f59), floral = mat(0x3a8e80);
  const dark = mat(0x373c3a), blush = mat(0xb75a4d), basketMat = mat(0xd29855);
  cylinder(body, 0.49, 0.76, 1.18, 0, 1.48, 0, floral);
  cylinder(body, 0.28, 0.52, 0.62, 0, 0.71, 0, materials.navy);
  ball(body, 0.39, 0, 2.35, -0.08, skin);
  ball(body, 0.42, 0, 2.62, 0.035, scarf);
  box(body, 0.57, 0.1, 0.17, 0, 2.84, -0.28, scarf);
  ball(body, 0.075, -0.15, 2.37, -0.44, dark, 8, 6);
  ball(body, 0.075, 0.15, 2.37, -0.44, dark, 8, 6);
  ball(body, 0.065, -0.29, 2.19, -0.37, blush, 8, 6);
  ball(body, 0.065, 0.29, 2.19, -0.37, blush, 8, 6);
  const leftArm = new THREE.Group(); leftArm.position.set(-0.56, 1.85, 0); body.add(leftArm);
  cylinder(leftArm, 0.17, 0.14, 0.78, -0.1, -0.34, 0, floral);
  ball(leftArm, 0.16, -0.14, -0.77, 0, skin);
  const rightArm = new THREE.Group(); rightArm.position.set(0.56, 1.85, 0); body.add(rightArm);
  cylinder(rightArm, 0.17, 0.14, 0.78, 0.1, -0.34, 0, floral);
  ball(rightArm, 0.16, 0.14, -0.77, 0, skin);
  const legs = [-0.27, 0.27].map((x) => {
    const leg = new THREE.Group(); leg.position.set(x, 0.67, 0); body.add(leg);
    cylinder(leg, 0.16, 0.13, 0.62, 0, -0.3, 0, skin);
    box(leg, 0.37, 0.17, 0.58, 0, -0.66, -0.15, dark);
    return leg;
  });
  box(body, 0.75, 0.56, 0.5, 0, 1.47, 0.55, basketMat);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 5, 12, Math.PI), basketMat);
  handle.rotation.x = Math.PI / 2; handle.position.set(0, 1.8, 0.55); body.add(handle);
  for (let i = 0; i < 3; i++) ball(body, 0.16, (i - 1) * 0.22, 1.83, 0.55, [materials.leaf, materials.coral, materials.yellow][i]);
  return { root, body, legs, leftArm, rightArm };
}

function makeObstacle(kind) {
  const group = new THREE.Group();
  if (kind === 'bucket') {
    cylinder(group, 0.57, 0.42, 0.95, 0, 0.48, 0, materials.coral);
    cylinder(group, 0.59, 0.59, 0.1, 0, 0.96, 0, materials.cream);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.045, 5, 14, Math.PI), materials.navy);
    handle.position.y = 0.88; group.add(handle);
  } else if (kind === 'cart') {
    box(group, 2.1, 1.12, 1.4, 0, 0.92, 0, materials.teal);
    box(group, 2.25, 0.16, 1.55, 0, 1.56, 0, materials.yellow);
    for (const x of [-0.8, 0.8]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 12), materials.navy);
      wheel.rotation.z = Math.PI / 2; wheel.position.set(x, 0.28, -0.6); group.add(wheel);
    }
    for (let i = 0; i < 4; i++) ball(group, 0.21, (i - 1.5) * 0.46, 1.74, 0, [materials.leaf, materials.coral][i % 2]);
  } else {
    box(group, 1.9, 0.22, 1.4, 0, 0.45, 0, materials.terracotta);
    for (const x of [-0.75, 0.75]) box(group, 0.15, 0.86, 0.15, x, 0.45, 0, materials.navy);
    box(group, 1.65, 0.75, 0.09, 0, 0.95, 0.55, materials.yellow);
  }
  return group;
}

export function createWorld(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6e9ca);
  scene.fog = new THREE.FogExp2(0xf6e9ca, 0.012);
  const camera = new THREE.PerspectiveCamera(59, 1, 0.1, 210);
  camera.position.set(0, 7.5, -13.7);
  camera.lookAt(0, 1.4, 17);
  scene.add(new THREE.HemisphereLight(0xfff5d9, 0x688d85, 2.3));
  const sun = new THREE.DirectionalLight(0xffdfad, 2.1);
  sun.position.set(-6, 18, -10); scene.add(sun);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  container.appendChild(renderer.domElement);
  const tiles = Array.from({ length: 8 }, (_, i) => {
    const tile = makeTile(i); tile.position.z = (i - 1) * 26; scene.add(tile); return tile;
  });
  const emak = makeEmak(); scene.add(emak.root);
  const obstacleMeshes = new Set();
  const resize = () => {
    const width = container.clientWidth, height = container.clientHeight;
    camera.aspect = width / height;
    camera.fov = width < 700 ? 70 : 59;
    camera.updateProjectionMatrix(); renderer.setSize(width, height, false);
  };
  window.addEventListener('resize', resize); resize();
  function addObstacle(kind, lane, z) {
    const mesh = makeObstacle(kind); mesh.position.set(LANES[lane], 0, z);
    scene.add(mesh); obstacleMeshes.add(mesh); return mesh;
  }
  function removeObstacle(mesh) { scene.remove(mesh); obstacleMeshes.delete(mesh); }
  function clearObstacles() { for (const mesh of obstacleMeshes) removeObstacle(mesh); }
  function update(dt, elapsed, distance, lane, height, running) {
    const targetX = LANES[lane];
    emak.root.position.x += (targetX - emak.root.position.x) * Math.min(1, dt * 13);
    emak.root.position.y = height;
    const stride = running ? Math.sin(elapsed * 18) : Math.sin(elapsed * 2) * 0.15;
    emak.body.position.y = running ? Math.abs(stride) * 0.085 : Math.sin(elapsed * 2) * 0.045;
    emak.body.rotation.z = (targetX - emak.root.position.x) * -0.045;
    emak.legs[0].rotation.x = stride * 0.65;
    emak.legs[1].rotation.x = -stride * 0.65;
    emak.leftArm.rotation.x = -stride * 0.6;
    emak.rightArm.rotation.x = stride * 0.6;
    if (running) {
      for (const tile of tiles) {
        tile.position.z -= distance;
        if (tile.position.z < -48) tile.position.z += tiles.length * 26;
      }
    }
  }
  function render() { renderer.render(scene, camera); }
  return { update, render, addObstacle, removeObstacle, clearObstacles, dispose() { window.removeEventListener('resize', resize); renderer.dispose(); } };
}
