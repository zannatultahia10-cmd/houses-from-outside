import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function normalizeModel(root, targetSize, groundY = 0) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);

  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = targetSize / maxDim;
  root.scale.multiplyScalar(scale);

  root.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(root);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);

  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y += groundY - scaledBox.min.y;

  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return root;
}

export async function loadProjectModels() {
  const loader = new GLTFLoader();

  const loadGLTF = (url) =>
    new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });

  const [officeGltf, cottageGltf] = await Promise.all([
    loadGLTF('./assets/office-building.glb'),
    loadGLTF('./assets/cottage.glb'),
  ]);

  const officeTemplate = normalizeModel(officeGltf.scene, 14, 0);
  const cottageTemplate = normalizeModel(cottageGltf.scene, 6.2, 0);

  return { officeTemplate, cottageTemplate };
}

export function createInstance(template, x, y, z, rotY = 0, scaleMul = 1) {
  const instance = template.clone(true);
  instance.scale.multiplyScalar(scaleMul);
  instance.position.set(x, y, z);
  instance.rotation.y = rotY;

  instance.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return instance;
}

export function setCottageTextureMode(cottageGroup, mode, textures = {}) {
  cottageGroup.traverse((child) => {
    if (!child.isMesh || !child.material) return;

    if (!child.userData.originalMaterial) {
      child.userData.originalMaterial = Array.isArray(child.material)
        ? child.material.map((m) => m.clone())
        : child.material.clone();
    }

    if (mode === 'original') {
      child.material = Array.isArray(child.userData.originalMaterial)
        ? child.userData.originalMaterial.map((m) => m.clone())
        : child.userData.originalMaterial.clone();
      return;
    }

    const chosenTex = mode === 'brick' ? textures.brick : textures.plaster;
    const hasLoadedImage = Boolean(chosenTex && chosenTex.image);
    const hasUV = Boolean(child.geometry && child.geometry.attributes && child.geometry.attributes.uv);

    const tintColor = mode === 'brick' ? 0xf7e1d0 : 0xfff8eb;
    const fallbackColor = mode === 'brick' ? 0xb85d43 : 0xe8dcc5;

    const baseList = Array.isArray(child.userData.originalMaterial)
      ? child.userData.originalMaterial
      : [child.userData.originalMaterial];

    const nextMats = baseList.map((origMat) => {
      const mat = origMat.clone();
      const c = mat.color ? mat.color.clone() : new THREE.Color(0xffffff);
      const luminance = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

      if (luminance > 0.16 && !mat.transparent) {
        if (hasLoadedImage && hasUV) {
          mat.map = chosenTex;
          mat.color = new THREE.Color(tintColor);
        } else {
          mat.map = null;
          mat.color = new THREE.Color(fallbackColor);
        }
        mat.metalness = 0.05;
        mat.roughness = 0.85;
        mat.needsUpdate = true;
      }

      return mat;
    });

    child.material = Array.isArray(child.material) ? nextMats : nextMats[0];
  });
}