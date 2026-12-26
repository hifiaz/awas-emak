import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LANES } from './rules.js';

const palette = {
  road: 0xa7a7a7, curb: 0xa99f8b, sidewalk: 0xb9b1a3, wall: 0xded8c6,
  terracotta: 0xa6694e, coral: 0xc87358, mint: 0x9aaf9d, teal: 0x397473,
  navy: 0x414d50, yellow: 0xd9af69, cream: 0xece5d3, leaf: 0x548064,
};
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
const materials = Object.fromEntries(Object.entries(palette).map(([key, color]) => [key, mat(color)]));
const loader = new THREE.TextureLoader();
function surface(name, color, repeatX, repeatY, bumpScale) {
  const map = loader.load(`/textures/${name}.jpg`);
  const bumpMap = loader.load(`/textures/${name}-height.jpg`);
  for (const texture of [map, bumpMap]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = 4;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return mat(color, { map, bumpMap, bumpScale });
}
materials.road = surface('asphalt', palette.road, 2, 4, 0.055);
materials.sidewalk = surface('pavers', palette.sidewalk, 2, 5, 0.055);
const facades = [0xe1d4bb, 0xb6c5b3, 0xc7987d, 0xe0d8c8].map(color => surface('plaster', color, 2, 2, 0.035));
facades[2] = surface('brick', 0xffffff, 2, 3, 0.045);
const roofMaterial = surface('roof', 0xc4a79a, 3, 3, 0.08);
const fabricMap = loader.load('/textures/batik.jpg');
fabricMap.colorSpace = THREE.SRGBColorSpace;
fabricMap.wrapS = fabricMap.wrapT = THREE.RepeatWrapping;
fabricMap.repeat.set(3, 2);
const batik = mat(0xffffff, { map: fabricMap });
const dogCoat = mat(0x9a7858), dogEar = mat(0x4f4439);
const coinGold = mat(0xf6bd3e, { metalness: 0.65, roughness: 0.24 });
const glass = mat(0x6e9292, { metalness: 0.25, roughness: 0.2 });
const signMaterials = new Map();
function signMaterial(label) {
  if (signMaterials.has(label)) return signMaterials.get(label);
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#24534b'; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#e8d3a6'; ctx.fillRect(12, 12, 488, 104);
  ctx.fillStyle = '#24463f'; ctx.font = 'bold 48px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, 256, 81);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map });
  signMaterials.set(label, material);
  return material;
}

const geometries = new Map();
function geometry(key, make) {
  if (!geometries.has(key)) geometries.set(key, make());
  return geometries.get(key);
}
function box(parent, width, height, depth, x, y, z, material, rotation = 0) {
  const shape = geometry(`box:${width}:${height}:${depth}`, () => new THREE.BoxGeometry(width, height, depth));
  const mesh = new THREE.Mesh(shape, material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotation;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function ball(parent, radius, x, y, z, material, w = 12, h = 8) {
  const shape = geometry(`sphere:${radius}:${w}:${h}`, () => new THREE.SphereGeometry(radius, w, h));
  const mesh = new THREE.Mesh(shape, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, top, bottom, height, x, y, z, material, segments = 10) {
  const shape = geometry(`cylinder:${top}:${bottom}:${height}:${segments}`, () => new THREE.CylinderGeometry(top, bottom, height, segments));
  const mesh = new THREE.Mesh(shape, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function house(parent, side, z, index) {
  const x = side * (9.1 + (index % 3) * 1.2);
  const height = 4.5 + (index % 4) * 0.9;
  const color = facades[index % 4];
  box(parent, 6, height, 8, x, height / 2 + 0.32, z, color);
  box(parent, 6.5, 0.24, 8.5, x, height + 0.44, z, roofMaterial);
  const leftRoof = box(parent, 3.5, 0.13, 8.8, x - 1.54, height + 0.97, z, roofMaterial);
  const rightRoof = box(parent, 3.5, 0.13, 8.8, x + 1.54, height + 0.97, z, roofMaterial);
  leftRoof.rotation.z = 0.28;
  rightRoof.rotation.z = -0.28;
  box(parent, 6.5, 0.42, 0.28, x, height + 0.66, z - 4.18, materials.terracotta);
  for (const offset of [-2.65, 2.65]) box(parent, 0.12, height, 0.14, x + offset, height / 2 + 0.32, z - 4.04, materials.cream);
  box(parent, 1.45, 2.65, 0.12, x - side * 1.25, 1.65, z - 4.06, materials.navy);
  box(parent, 1.8, 1.55, 0.14, x + side * 1.15, 3.0, z - 4.07, materials.navy);
  box(parent, 1.57, 1.32, 0.15, x + side * 1.15, 3.0, z - 4.16, glass);
  box(parent, 1.91, 0.13, 0.32, x + side * 1.15, 2.23, z - 4.2, materials.cream);
  box(parent, 0.1, 1.6, 0.17, x + side * 1.15, 3, z - 4.25, materials.cream);
  box(parent, 1.9, 0.1, 0.17, x + side * 1.15, 3, z - 4.25, materials.cream);
  box(parent, 1.7, 0.13, 0.12, x - side * 1.25, 3.05, z - 4.17, materials.cream);
  box(parent, 1.7, 0.16, 0.64, x - side * 1.25, 0.25, z - 4.42, materials.sidewalk);
  ball(parent, 0.07, x - side * 1.75, 1.65, z - 4.22, materials.yellow, 10, 8);
  if (index % 3 === 0) {
    const sign = box(parent, 2.8, 0.7, 0.08, x, height - 0.7, z - 4.28, signMaterial(['WARUNG MAK', 'KOPI PAGI', 'TOKO KELONTONG'][Math.floor(index / 3) % 3]));
    sign.castShadow = false;
  }
  for (const pipeX of [-2.9, 2.9]) cylinder(parent, 0.045, 0.045, height - 0.7, x + pipeX, height / 2, z - 4.12, materials.navy, 8);
  box(parent, 1.95, 0.34, 1.25, x + side * 1.15, 3.92, z - 4.65, materials.yellow);
  box(parent, 0.55, 0.34, 0.14, x - side * 1.2, 2.2, z - 4.18, materials.yellow);
  if (index % 3 === 1) {
    const colors = [materials.mint, materials.yellow, materials.coral];
    for (let i = 0; i < 3; i++) box(parent, 0.6, 0.74, 0.035, x - 1.7 + i * 0.8, 3.0, z - 4.3, colors[i]);
    box(parent, 2.6, 0.025, 0.025, x - 0.9, 3.42, z - 4.36, materials.navy);
  }
  if (index % 2 === 0) {
    cylinder(parent, 0.42, 0.35, 0.62, side * 6.4, 0.38, z - 2.5, materials.terracotta);
    cylinder(parent, 0.6, 0.24, 1.2, side * 6.4, 1.17, z - 2.5, materials.leaf, 10);
    for (const angle of [-0.8, 0, 0.8]) {
      const leaf = ball(parent, 0.44, side * 6.4 + Math.sin(angle) * 0.34, 1.7, z - 2.5 + Math.cos(angle) * 0.22, materials.leaf, 12, 10);
      leaf.scale.set(0.34, 1.25, 0.24);
      leaf.rotation.z = angle;
    }
  }
}

function bakeTile(group) {
  group.updateMatrixWorld(true);
  const byMaterial = new Map();
  const lights = [];
  group.traverse(object => {
    if (object.isLight) lights.push(object);
    if (!object.isMesh) return;
    if (!byMaterial.has(object.material)) byMaterial.set(object.material, []);
    byMaterial.get(object.material).push(object.geometry.clone().applyMatrix4(object.matrixWorld));
  });
  const baked = new THREE.Group();
  for (const [material, parts] of byMaterial) {
    const merged = mergeGeometries(parts, false);
    for (const part of parts) part.dispose();
    if (!merged) throw new Error('Could not merge street geometry');
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = material !== materials.road && material !== materials.sidewalk;
    mesh.receiveShadow = true;
    baked.add(mesh);
  }
  for (const light of lights) {
    light.updateWorldMatrix(true, false);
    light.position.setFromMatrixPosition(light.matrixWorld);
    baked.add(light);
  }
  return baked;
}

function motorbike(parent, side, z) {
  const x = side * 8.5;
  for (const dz of [-0.65, 0.65]) {
    const wheel = cylinder(parent, 0.3, 0.3, 0.13, x, 0.39, z + dz, materials.navy, 14);
    wheel.rotation.z = Math.PI / 2;
    cylinder(parent, 0.13, 0.13, 0.14, x + side * 0.08, 0.39, z + dz, materials.curb, 12).rotation.z = Math.PI / 2;
  }
  box(parent, 0.52, 0.37, 1.36, x, 0.82, z, materials.coral);
  box(parent, 0.54, 0.13, 0.72, x, 1.09, z - 0.2, materials.navy);
  box(parent, 0.09, 0.73, 0.1, x, 1.15, z + 0.62, materials.navy);
  box(parent, 0.82, 0.07, 0.1, x, 1.5, z + 0.62, materials.navy);
  ball(parent, 0.12, x, 1.32, z + 0.71, materials.cream, 12, 8);
  box(parent, 0.28, 0.12, 0.08, x, 0.85, z - 0.74, materials.coral);
}

function streetLife(parent, side, z, index) {
  const x = side * 8.2;
  if (index % 4 === 0) {
    const fur = mat(0x87725b);
    const torso = ball(parent, 0.27, x, 0.58, z, fur, 14, 10);
    torso.scale.set(0.62, 0.7, 1.45);
    ball(parent, 0.19, x, 0.7, z - 0.35, fur, 12, 8);
    for (const dx of [-0.13, 0.13]) for (const dz of [-0.26, 0.26]) {
      cylinder(parent, 0.055, 0.04, 0.35, x + dx, 0.25, z + dz, fur, 8);
    }
    for (const dx of [-0.12, 0.12]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.21, 8), fur);
      ear.position.set(x + dx, 0.91, z - 0.39); parent.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0.58, z + 0.35), new THREE.Vector3(x, 0.87, z + 0.58),
      new THREE.Vector3(x, 1.05, z + 0.44),
    ]), 10, 0.06, 6), fur);
    parent.add(tail);
  } else if (index % 4 === 1) {
    const feathers = mat(0xe5dfc9);
    const chest = ball(parent, 0.28, x, 0.63, z, feathers, 14, 10);
    chest.scale.set(0.7, 1.1, 1.1);
    ball(parent, 0.16, x, 1.02, z - 0.12, feathers, 12, 8);
    cylinder(parent, 0.05, 0.05, 0.32, x - 0.1, 0.23, z, materials.terracotta, 8);
    cylinder(parent, 0.05, 0.05, 0.32, x + 0.1, 0.23, z, materials.terracotta, 8);
    ball(parent, 0.08, x, 1.23, z - 0.15, materials.coral, 8, 6);
    box(parent, 0.12, 0.09, 0.19, x, 1.02, z - 0.32, materials.yellow);
  } else if (index % 4 === 2) {
    const shirt = mat(0x7d9b74), skin = mat(0xa87757);
    box(parent, 0.55, 0.67, 0.38, x, 1.23, z, shirt);
    ball(parent, 0.22, x, 1.8, z - 0.04, skin, 14, 10);
    ball(parent, 0.23, x, 1.96, z + 0.09, materials.navy, 12, 8);
    for (const dx of [-0.17, 0.17]) box(parent, 0.15, 0.5, 0.19, x + dx, 0.69, z - 0.18, materials.navy);
    box(parent, 1.6, 0.65, 0.5, x, 0.33, z + 0.36, materials.curb);
  } else {
    const sack = ball(parent, 0.34, x, 0.35, z, materials.navy, 12, 8);
    sack.scale.set(1.1, 1.05, 0.85);
    cylinder(parent, 0.08, 0.17, 0.2, x, 0.69, z, materials.navy, 8);
    box(parent, 0.8, 0.27, 0.55, x - 0.65, 0.18, z + 0.45, materials.terracotta);
  }
}

function makeTile(index) {
  const group = new THREE.Group();
  box(group, 11.8, 0.28, 26, 0, -0.2, 0, materials.road);
  for (const side of [-1, 1]) {
    box(group, 0.27, 0.2, 26, side * 6.02, 0.03, 0, materials.curb);
    box(group, 5.7, 0.18, 26, side * 8.95, -0.09, 0, materials.sidewalk);
    box(group, 0.16, 0.04, 26, side * 5.6, -0.035, 0, materials.cream);
    if (index % 3 === 0 && side === -1) {
      for (const z of [-6, -2]) box(group, 0.68, 0.2, 0.45, side * 7.4, 0.12, z, materials.curb);
    }
    for (const drainZ of [-9, 4, 11]) {
      box(group, 0.52, 0.025, 0.8, side * 6.45, 0.014, drainZ, materials.navy);
      for (const line of [-0.23, 0, 0.23]) box(group, 0.36, 0.027, 0.035, side * 6.45, 0.032, drainZ + line, materials.curb);
      if (index % 2 === 0) {
        const leaf = box(group, 0.2, 0.015, 0.07, side * 6.8, 0.056, drainZ + 0.48, materials.terracotta);
        leaf.rotation.y = 0.6;
      }
    }
    house(group, side, -6, index * 2 + (side + 1) / 2);
    house(group, side, 6, index * 2 + (side + 1) / 2 + 3);
    if (index % 3 === 0 && side === 1) motorbike(group, side, 0);
    if (side === -1) streetLife(group, side, 3, index);
    for (const dz of [-10, 9]) {
      cylinder(group, 0.09, 0.12, 5.8, side * 6.7, 2.9, dz, materials.navy, 7);
      ball(group, 0.21, side * 6.7, 5.9, dz, materials.yellow, 16, 12);
      const bulb = new THREE.PointLight(0xffd49a, 1.2, 8);
      if (index === 0 && dz === 9) { bulb.position.set(side * 6.7, 5.9, dz); group.add(bulb); }
    }
  }
  if (index % 2 === 0) {
    const flagpole = cylinder(group, 0.04, 0.04, 3.2, -7.6, 3.25, -1, materials.navy, 8);
    flagpole.rotation.z = 0.13;
    box(group, 1.0, 0.35, 0.035, -7.9, 4.72, -1, materials.coral);
    box(group, 1.0, 0.35, 0.035, -7.9, 4.37, -1, materials.cream);
    const cable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.7, 5.7, 9), new THREE.Vector3(0, 4.9, 9.3), new THREE.Vector3(6.7, 5.7, 9),
    ]);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(cable, 16, 0.025, 4, false), materials.navy);
    group.add(wire);
  }
  if (index % 3 === 1) {
    for (let x = -5.2; x <= 5.2; x += 0.68) {
      box(group, 0.64, 0.08, 0.72, x, 0.04, 8, x % 1.36 < 0.68 ? materials.yellow : materials.navy);
    }
  }
  for (const laneEdge of [-1.55, 1.55]) {
    for (let dz = -10; dz <= 10; dz += 5.5) box(group, 0.1, 0.02, 2.6, laneEdge, -0.045, dz, materials.cream);
  }
  for (let dz = -12; dz < 12; dz += 8) {
    box(group, 0.8, 0.012, 0.11, -4.6, -0.035, dz, materials.curb);
  }
  const tile = bakeTile(group);
  tile.scale.x = 0.66;
  return tile;
}

function makeEmak() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  root.rotation.y = Math.PI;
  root.scale.setScalar(1.18);
  const skin = mat(0xb9805d, { roughness: 0.78 }), hair = mat(0x302b27), floral = batik;
  const dark = mat(0x373c3a), blush = mat(0xb75a4d);
  const marketBags = [mat(0xffd69a, { transparent: true, opacity: 0.78, depthWrite: false }), mat(0xdbe4c9, { transparent: true, opacity: 0.7, depthWrite: false })];
  const blouse = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0.39, 0.91), new THREE.Vector2(0.44, 1.03),
    new THREE.Vector2(0.38, 1.26), new THREE.Vector2(0.37, 1.53),
    new THREE.Vector2(0.47, 1.87), new THREE.Vector2(0.38, 2.0),
    new THREE.Vector2(0.18, 2.05),
  ], 20), floral);
  blouse.castShadow = true; body.add(blouse);
  const skirt = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0.51, 0.62), new THREE.Vector2(0.56, 0.75),
    new THREE.Vector2(0.43, 1.11), new THREE.Vector2(0.38, 1.3),
  ], 20), materials.navy);
  skirt.castShadow = true; body.add(skirt);
  ball(body, 0.31, 0, 2.37, -0.08, skin, 24, 16);
  ball(body, 0.33, 0, 2.59, 0.1, hair, 24, 16);
  ball(body, 0.21, 0, 2.82, 0.26, hair, 20, 12);
  const bunBand = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 18), materials.yellow);
  bunBand.position.set(0, 2.83, 0.29); body.add(bunBand);
  for (const offset of [-0.05, 0.05]) {
    const pin = box(body, 0.028, 0.26, 0.025, 0.12 + offset, 2.85, 0.42, materials.yellow);
    pin.rotation.z = 0.6;
  }
  ball(body, 0.085, 0, 2.27, -0.4, skin, 12, 8);
  for (const side of [-1, 1]) ball(body, 0.075, side * 0.3, 2.33, -0.07, skin, 10, 8);
  box(body, 0.67, 0.84, 0.07, 0, 1.45, -0.42, materials.cream);
  for (const side of [-1, 1]) {
    box(body, 0.08, 0.48, 0.08, side * 0.27, 1.99, -0.39, materials.cream);
    box(body, 0.34, 0.065, 0.08, side * 0.33, 1.25, 0.34, materials.cream).rotation.z = side * 0.22;
  }
  ball(body, 0.075, -0.15, 2.37, -0.44, dark, 8, 6);
  ball(body, 0.075, 0.15, 2.37, -0.44, dark, 8, 6);
  ball(body, 0.065, -0.29, 2.19, -0.37, blush, 8, 6);
  ball(body, 0.065, 0.29, 2.19, -0.37, blush, 8, 6);
  const leftArm = new THREE.Group(); leftArm.position.set(-0.44, 1.87, 0); body.add(leftArm);
  cylinder(leftArm, 0.17, 0.14, 0.78, -0.1, -0.34, 0, floral);
  ball(leftArm, 0.16, -0.14, -0.77, 0, skin);
  const rightArm = new THREE.Group(); rightArm.position.set(0.44, 1.87, 0); body.add(rightArm);
  cylinder(rightArm, 0.17, 0.14, 0.78, 0.1, -0.34, 0, floral);
  ball(rightArm, 0.16, 0.14, -0.77, 0, skin);
  const legs = [-0.27, 0.27].map((x) => {
    const leg = new THREE.Group(); leg.position.set(x, 0.67, 0); body.add(leg);
    cylinder(leg, 0.15, 0.105, 0.62, 0, -0.3, 0, skin, 16);
    const sandal = box(leg, 0.33, 0.09, 0.51, 0, -0.68, -0.16, materials.terracotta);
    box(leg, 0.32, 0.055, 0.12, 0, -0.59, -0.33, dark);
    if (x > 0) { sandal.rotation.y = 0.3; sandal.position.z -= 0.1; }
    return leg;
  });
  for (const [arm, handX, bagColor] of [[leftArm, -0.14, marketBags[0]], [rightArm, 0.14, marketBags[1]]]) {
    const bag = new THREE.Group(); bag.position.set(handX, -1.07, 0); arm.add(bag);
    const sack = ball(bag, 0.32, 0, -0.2, 0, bagColor, 16, 12);
    sack.scale.set(1, 1.18, 0.72);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 6, 14, Math.PI), bagColor);
    handle.rotation.z = Math.PI; handle.position.y = 0.12; bag.add(handle);
    for (const [i, material] of [materials.leaf, materials.coral, materials.yellow].entries()) {
      ball(bag, 0.12, (i - 1) * 0.16, 0.07 + (i % 2) * 0.07, 0, material, 12, 8);
    }
  }
  return { root, body, legs, leftArm, rightArm };
}

function makeObstacle(kind) {
  const group = new THREE.Group();
  if (kind === 'bucket') {
    cylinder(group, 0.57, 0.42, 0.95, 0, 0.48, 0, materials.coral);
    cylinder(group, 0.59, 0.59, 0.1, 0, 0.96, 0, materials.cream);
    cylinder(group, 0.43, 0.43, 0.016, 0, 1.02, 0, materials.navy, 16);
    box(group, 0.07, 0.54, 0.02, 0, 0.47, -0.48, materials.cream);
    const handle = new THREE.Mesh(geometry('bucket-handle', () => new THREE.TorusGeometry(0.57, 0.045, 5, 14, Math.PI)), materials.navy);
    handle.position.y = 0.88; group.add(handle);
  } else if (kind === 'cart') {
    box(group, 2.1, 1.12, 1.4, 0, 0.92, 0, materials.teal);
    box(group, 2.25, 0.13, 1.55, 0, 1.56, 0, materials.yellow);
    for (const x of [-0.95, 0.95]) {
      for (const z of [-0.63, 0.63]) cylinder(group, 0.045, 0.045, 1.1, x, 2.12, z, materials.navy, 8);
    }
    box(group, 2.45, 0.15, 1.8, 0, 2.72, 0, materials.coral);
    box(group, 1.45, 0.53, 0.04, 0, 2.17, -0.66, glass);
    box(group, 0.78, 0.32, 0.055, 0, 2.34, -0.72, signMaterial('BAKSO'));
    for (const x of [-0.8, 0.8]) {
      const wheel = new THREE.Mesh(geometry('cart-wheel', () => new THREE.CylinderGeometry(0.28, 0.28, 0.16, 12)), materials.navy);
      wheel.rotation.z = Math.PI / 2; wheel.position.set(x, 0.28, -0.6); group.add(wheel);
    }
    for (let i = 0; i < 4; i++) ball(group, 0.2, (i - 1.5) * 0.46, 1.72, 0, [materials.leaf, materials.coral][i % 2]);
    for (const x of [-0.48, 0.48]) cylinder(group, 0.18, 0.14, 0.12, x, 1.68, 0.48, materials.cream, 12);
  } else if (kind === 'dog') {
    const coat = dogCoat, darkCoat = dogEar;
    const torso = ball(group, 0.44, 0, 0.68, 0, coat, 16, 10);
    torso.scale.set(1.3, 0.74, 0.85);
    ball(group, 0.26, 0, 0.89, -0.4, coat, 14, 10);
    for (const x of [-0.29, 0.29]) {
      const ear = new THREE.Mesh(geometry('dog-ear', () => new THREE.ConeGeometry(0.12, 0.31, 8)), darkCoat);
      ear.position.set(x, 1.13, -0.45); group.add(ear);
      for (const z of [-0.2, 0.32]) cylinder(group, 0.1, 0.07, 0.43, x, 0.26, z, coat, 10);
    }
    ball(group, 0.08, 0, 0.77, -0.66, darkCoat, 10, 8);
    const tail = box(group, 0.12, 0.12, 0.54, 0, 0.88, 0.55, coat);
    tail.rotation.x = -0.45;
  } else {
    box(group, 1.9, 0.22, 1.4, 0, 0.45, 0, materials.terracotta);
    for (const x of [-0.75, 0.75]) box(group, 0.15, 0.86, 0.15, x, 0.45, 0, materials.navy);
    box(group, 1.65, 0.75, 0.09, 0, 0.95, 0.55, materials.yellow);
  }
  return group;
}

function makeCoin() {
  const group = new THREE.Group();
  const edge = new THREE.Mesh(geometry('coin-edge', () => new THREE.CylinderGeometry(0.34, 0.34, 0.07, 16)), coinGold);
  edge.rotation.x = Math.PI / 2; group.add(edge);
  const ring = new THREE.Mesh(geometry('coin-ring', () => new THREE.TorusGeometry(0.23, 0.045, 6, 16)), materials.yellow);
  ring.position.z = -0.045; group.add(ring);
  const center = box(group, 0.07, 0.26, 0.055, 0, 0, -0.07, materials.yellow);
  center.castShadow = false;
  return group;
}

export function createWorld(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb5c9cb);
  scene.fog = new THREE.FogExp2(0xb5c9cb, 0.013);
  const camera = new THREE.PerspectiveCamera(59, 1, 0.1, 115);
  camera.position.set(0, 7.5, -13.7);
  camera.lookAt(0, 1.4, 17);
  scene.add(new THREE.HemisphereLight(0xdce9ef, 0x867d6e, 1.65));
  const sun = new THREE.DirectionalLight(0xffe6c4, 2.8);
  sun.position.set(-12, 22, -18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -24; sun.shadow.camera.right = 24;
  sun.shadow.camera.top = 28; sun.shadow.camera.bottom = -28;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2.5;
  scene.add(sun);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL || gl.RENDERER);
  const software = /swiftshader|llvmpipe|software/i.test(rendererName);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1.25 : 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.appendChild(renderer.domElement);
  const tiles = Array.from({ length: 6 }, (_, i) => {
    const tile = makeTile(i); tile.position.z = (i - 1) * 26; scene.add(tile); return tile;
  });
  const emak = makeEmak(); scene.add(emak.root);
  const obstacleMeshes = new Set();
  const coinMeshes = new Set();
  const resize = () => {
    const width = container.clientWidth, height = container.clientHeight;
    camera.aspect = width / height;
    camera.fov = width < 700 ? 70 : 59;
    camera.updateProjectionMatrix(); renderer.setSize(width, height, false);
  };
  window.addEventListener('resize', resize); resize();
  const simplerMaterials = new Map();
  let reducedQuality = false;
  function simplify(root) {
    root.traverse(object => {
      if (!object.isMesh || !object.material.isMeshStandardMaterial) return;
      const original = object.material;
      if (!simplerMaterials.has(original)) {
        simplerMaterials.set(original, new THREE.MeshLambertMaterial({ color: original.color, map: original.map, transparent: original.transparent, opacity: original.opacity, depthWrite: original.depthWrite }));
      }
      object.material = simplerMaterials.get(original);
      object.castShadow = false;
    });
  }
  function reduceQuality() {
    if (reducedQuality) return;
    reducedQuality = true;
    renderer.shadowMap.enabled = false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 0.4));
    for (const tile of tiles) simplify(tile);
    simplify(emak.root);
    for (const mesh of obstacleMeshes) simplify(mesh);
    for (const mesh of coinMeshes) simplify(mesh);
    resize();
  }
  if (software) reduceQuality();
  function addObstacle(kind, lane, z) {
    const mesh = makeObstacle(kind); mesh.position.set(LANES[lane], 0, z);
    scene.add(mesh); obstacleMeshes.add(mesh);
    if (reducedQuality) simplify(mesh);
    return mesh;
  }
  function addCoin(lane, z) {
    const mesh = makeCoin(); mesh.position.set(LANES[lane], 1.45, z);
    scene.add(mesh); coinMeshes.add(mesh);
    if (reducedQuality) simplify(mesh);
    return mesh;
  }
  function removeCoin(mesh) { scene.remove(mesh); coinMeshes.delete(mesh); }
  function clearCoins() { for (const mesh of coinMeshes) removeCoin(mesh); }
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
        const near = tile.position.z > -38 && tile.position.z < 40;
        if (tile.userData.near !== near) {
          tile.userData.near = near;
          tile.traverse(object => { if (object.isMesh) object.castShadow = near && object.material !== materials.road && object.material !== materials.sidewalk; });
        }
      }
    }
  }
  let slowFrames = 0;
  function render() {
    const started = performance.now();
    renderer.render(scene, camera);
    if (!reducedQuality && performance.now() - started > 45 && ++slowFrames >= 3) reduceQuality();
  }
  return { update, render, addObstacle, removeObstacle, clearObstacles, addCoin, removeCoin, clearCoins, dispose() { window.removeEventListener('resize', resize); renderer.dispose(); } };
}
