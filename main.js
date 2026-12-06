import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadProjectModels, createInstance, setCottageTextureMode } from './glbLoader.js';
import { degToRad } from './math.js';

// ১. Renderer ও Scene সেটআপ
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ec9eb);
scene.fog = new THREE.FogExp2(0xcde4f5, 0.0055);

// ২. Camera ও OrbitControls
const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.1,
  350
);
camera.position.set(0, 7.5, 38);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 3.2, -5);
controls.maxPolarAngle = Math.PI * 0.485;
controls.minDistance = 6;
controls.maxDistance = 110;
controls.update();

// ৩. Lighting (Hemisphere + Orbiting Directional Light)
const hemiLight = new THREE.HemisphereLight(0xcce6ff, 0x6b8f5e, 1.55);
hemiLight.position.set(0, 50, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff4dc, 2.2);
sunLight.position.set(22, 28, 22);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 1024;
sunLight.shadow.mapSize.height = 1024;
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 120;
const d = 45;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// ৪. Ground Plane ও Central Road
const groundGeo = new THREE.PlaneGeometry(320, 320);
const groundMat = new THREE.MeshStandardMaterial({
  color: 0x6c945c,
  roughness: 0.95,
  metalness: 0.0,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const roadWidth = 9.5;
const roadLength = 160;
const roadGeo = new THREE.PlaneGeometry(roadWidth, roadLength);
const roadMat = new THREE.MeshStandardMaterial({
  color: 0x34383d,
  roughness: 0.88,
  metalness: 0.05,
});
const road = new THREE.Mesh(roadGeo, roadMat);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.02, -15);
road.receiveShadow = true;
scene.add(road);

// রাস্তার দুই পাশে বর্ডার ও মাঝের সাদা দাগ
const curbGeo = new THREE.BoxGeometry(0.45, 0.14, roadLength);
const curbMat = new THREE.MeshStandardMaterial({
  color: 0xc8c4b8,
  roughness: 0.85,
});
const leftCurb = new THREE.Mesh(curbGeo, curbMat);
leftCurb.position.set(-roadWidth / 2 - 0.2, 0.07, -15);
leftCurb.castShadow = true;
leftCurb.receiveShadow = true;
scene.add(leftCurb);

const rightCurb = new THREE.Mesh(curbGeo, curbMat);
rightCurb.position.set(roadWidth / 2 + 0.2, 0.07, -15);
rightCurb.castShadow = true;
rightCurb.receiveShadow = true;
scene.add(rightCurb);

const stripeGeo = new THREE.PlaneGeometry(0.28, 3.2);
const stripeMat = new THREE.MeshStandardMaterial({
  color: 0xf4f4f0,
  roughness: 0.7,
});
for (let z = 48; z >= -80; z -= 8) {
  const stripe = new THREE.Mesh(stripeGeo, stripeMat);
  stripe.rotation.x = -Math.PI / 2;
  stripe.position.set(0, 0.04, z);
  stripe.receiveShadow = true;
  scene.add(stripe);
}

// ৫. Procedural Trees (বিল্ডিংয়ের ওপর যেন না পড়ে)
function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  const trunkGeo = new THREE.CylinderGeometry(0.25 * scale, 0.38 * scale, 1.8 * scale, 8);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6d4c3d,
    roughness: 0.9,
  });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.9 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const foliageColors = [0x2d6a3e, 0x367a47, 0x3f8a50];
  const tiers = [
    { r: 1.85 * scale, h: 2.3 * scale, y: 2.4 * scale },
    { r: 1.45 * scale, h: 2.0 * scale, y: 3.7 * scale },
    { r: 1.0 * scale, h: 1.7 * scale, y: 4.9 * scale },
  ];

  tiers.forEach((t, idx) => {
    const coneGeo = new THREE.ConeGeometry(t.r, t.h, 8);
    const coneMat = new THREE.MeshStandardMaterial({
      color: foliageColors[idx % foliageColors.length],
      roughness: 0.85,
      flatShading: true,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    tree.add(cone);
  });

  tree.position.set(x, 0, z);
  return tree;
}

const treePositions = [
  [-7.5, 24, 0.95],
  [-7.5, 1, 1.0],
  [-7.5, -19, 1.05],
  [7.5, 24, 0.95],
  [7.5, -1, 1.0],
  [7.5, -20, 1.05],
  [-22, 6, 1.15],
  [22, 6, 1.15],
  [-22, -14, 1.2],
  [22, -14, 1.2],
];

for (const [x, z, s] of treePositions) {
  scene.add(createTree(x, z, s));
}

// ৬. Floating Clouds
const clouds = [];
function createCloud(x, y, z, speed) {
  const cloud = new THREE.Group();
  const puffMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
  });

  const puffs = [
    { r: 2.2, x: 0, y: 0, z: 0 },
    { r: 1.6, x: -1.9, y: -0.2, z: 0.2 },
    { r: 1.7, x: 1.9, y: -0.1, z: -0.2 },
    { r: 1.3, x: 0.4, y: 1.1, z: 0.3 },
  ];

  for (const p of puffs) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(p.r, 14, 12), puffMat);
    mesh.position.set(p.x, p.y, p.z);
    mesh.scale.y = 0.72;
    cloud.add(mesh);
  }

  cloud.position.set(x, y, z);
  cloud.userData.speed = speed;
  return cloud;
}

const cloudConfigs = [
  [-24, 24, -45, 0.7],
  [6, 27, -55, 0.55],
  [30, 23, -40, 0.8],
  [-12, 29, -70, 0.45],
];

for (const [x, y, z, speed] of cloudConfigs) {
  const c = createCloud(x, y, z, speed);
  clouds.push(c);
  scene.add(c);
}

// ৭. দূরের দিগন্তে মাঝারি উচ্চতার পাহাড় (Medium Mountain Range)
function createDistantMountainRange() {
  const geo = new THREE.PlaneGeometry(240, 42, 96, 18);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    const normZ = (z + 21) / 42;
    const edgeFade = Math.sin(Math.min(Math.max(normZ, 0), 1) * Math.PI);

    const ridge =
      Math.sin(x * 0.045) * 8.5 +
      Math.cos(x * 0.1 + 1.1) * 4.2 +
      Math.sin(x * 0.22) * 1.4;

    const passDip = 1 - Math.exp(-(x * x) / 600) * 0.25;
    const height = Math.max(0, (ridge + 9.5) * edgeFade * passDip);

    pos.setY(i, height);
  }

  geo.computeVertexNormals();

  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x678574,
    roughness: 0.95,
    metalness: 0.0,
    flatShading: true,
  });

  const mountain = new THREE.Mesh(geo, mountainMat);
  mountain.position.set(0, -0.3, -82);
  mountain.receiveShadow = true;
  return mountain;
}

scene.add(createDistantMountainRange());

// ৮. Textures, GLB Models ও Cottage Texture Cycling
const textureLoader = new THREE.TextureLoader();
const brickTexture = textureLoader.load('./assets/brick-wall.jpg');
brickTexture.wrapS = THREE.RepeatWrapping;
brickTexture.wrapT = THREE.RepeatWrapping;
brickTexture.repeat.set(3, 2);
brickTexture.colorSpace = THREE.SRGBColorSpace;

const cottageTextures = {
  brick: brickTexture,
  plaster: null,
};

const cottageInstances = [];
const textureModes = ['original', 'brick', 'plaster'];
const textureLabels = {
  original: 'Original',
  brick: 'Brick Wall',
  plaster: 'Warm Plaster',
};
let currentModeIndex = 0;

const toggleTextureBtn = document.getElementById('toggleTextureBtn');

function applyModeToAllCottages(mode) {
  for (const cottage of cottageInstances) {
    setCottageTextureMode(cottage, mode, cottageTextures);
  }
  if (toggleTextureBtn) {
    toggleTextureBtn.textContent = `Cottage Texture: ${textureLabels[mode]}`;
  }
}

function cycleCottageTexture() {
  currentModeIndex = (currentModeIndex + 1) % textureModes.length;
  applyModeToAllCottages(textureModes[currentModeIndex]);
}

if (toggleTextureBtn) {
  toggleTextureBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    cycleCottageTexture();
  });
}

// Raycaster দিয়ে কটেজে ক্লিক করে টেক্সচার বদলানো
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moveDist > 5) return; // ড্র্যাগ করলে ক্লিক ধরবে না

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(cottageInstances, true);
  if (hits.length > 0) {
    cycleCottageTexture();
  }
});

// ৯. বিল্ডিং ও কটেজ প্লেসমেন্ট
loadProjectModels()
  .then(({ officeTemplate, cottageTemplate }) => {
    const officePlacements = [
      [-16, 0, 18, degToRad(90), 1.0],
      [-16, 0, -2, degToRad(90), 1.0],
      [-16, 0, -22, degToRad(90), 1.0],
      [16, 0, 18, degToRad(-90), 1.0],
      [16, 0, -2, degToRad(-90), 1.0],
      [16, 0, -22, degToRad(-90), 1.0],
    ];

    for (const [x, y, z, rotY, s] of officePlacements) {
      scene.add(createInstance(officeTemplate, x, y, z, rotY, s));
    }

    const cottagePlacements = [
      [-9.2, 0, 9, degToRad(90), 1.0],
      [-9.2, 0, -11, degToRad(90), 1.0],
      [9.2, 0, 9, degToRad(-90), 1.0],
      [9.2, 0, -11, degToRad(-90), 1.0],
    ];

    for (const [x, y, z, rotY, s] of cottagePlacements) {
      const cottage = createInstance(cottageTemplate, x, y, z, rotY, s);
      cottageInstances.push(cottage);
      scene.add(cottage);
    }

    applyModeToAllCottages(textureModes[currentModeIndex]);
  })
  .catch((err) => {
    console.error('Failed to load GLB models:', err);
  });

// ১০. Light Orbit ও Road Camera টগল বাটন
let isLightOrbiting = true;
const toggleLightBtn = document.getElementById('toggleLightAnimBtn');
if (toggleLightBtn) {
  toggleLightBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    isLightOrbiting = !isLightOrbiting;
    toggleLightBtn.textContent = `Light Orbit: ${isLightOrbiting ? 'ON' : 'OFF'}`;
  });
}

let isRoadCameraActive = false;
const toggleCameraBtn = document.getElementById('toggleCameraAnimBtn');
if (toggleCameraBtn) {
  toggleCameraBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    isRoadCameraActive = !isRoadCameraActive;
    toggleCameraBtn.textContent = `Road Camera: ${isRoadCameraActive ? 'ON' : 'OFF'}`;
  });
}

controls.addEventListener('start', () => {
  if (isRoadCameraActive) {
    isRoadCameraActive = false;
    if (toggleCameraBtn) {
      toggleCameraBtn.textContent = 'Road Camera: OFF';
    }
  }
});

// ১১. Animation Loop
const clock = new THREE.Clock();
let lightAngle = Math.atan2(sunLight.position.z, sunLight.position.x);
const lightRadius = 32;
const lightHeight = 28;
const lightSpeed = 0.45;

let roadProgress = 0;
const roadCamSpeed = 0.22;

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();

  if (isLightOrbiting) {
    lightAngle += lightSpeed * delta;
    sunLight.position.x = Math.cos(lightAngle) * lightRadius;
    sunLight.position.z = Math.sin(lightAngle) * lightRadius;
    sunLight.position.y = lightHeight + Math.sin(lightAngle * 2) * 3;
    sunLight.lookAt(0, 0, 0);
  }

  if (isRoadCameraActive) {
    roadProgress += roadCamSpeed * delta;
    const wave = Math.sin(roadProgress);

    const targetCamZ = THREE.MathUtils.lerp(-38, 36, (wave + 1) * 0.5);
    const targetCamX = Math.sin(roadProgress * 0.5) * 1.4;
    const targetCamY = 6.2 + Math.cos(roadProgress) * 0.6;

    const smoothFactor = 1 - Math.exp(-5 * delta);
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, smoothFactor);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, smoothFactor);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, smoothFactor);

    const desiredLookZ = targetCamZ - 22;
    controls.target.x = THREE.MathUtils.lerp(controls.target.x, targetCamX * 0.4, smoothFactor);
    controls.target.y = THREE.MathUtils.lerp(controls.target.y, 3.2, smoothFactor);
    controls.target.z = THREE.MathUtils.lerp(controls.target.z, desiredLookZ, smoothFactor);
  }

  for (const cloud of clouds) {
    cloud.position.x += cloud.userData.speed * delta;
    if (cloud.position.x > 55) {
      cloud.position.x = -55;
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});