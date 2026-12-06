import * as THREE from 'three';

/**
 * ৩ডি মডেলকে নির্দিষ্ট মাপে স্কেল করে এবং মাটির (y = 0) ওপর ঠিকমতো বসায়
 * @param {THREE.Object3D} model - লোড করা ৩ডি মডেল
 * @param {number} targetSize - মডেলটি সর্বোচ্চ কত ইউনিট বড় হবে (যেমন: 12)
 * @param {{ x: number, y: number, z: number }} offset - মডেলটিকে ডানে-বামে বা সামনে-পেছনে সরানোর পজিশন
 */
export function normalizeModel(model, targetSize = 12, offset = { x: 0, y: 0, z: 0 }) {
  // ১. আগে মডেলের বর্তমান মাপ বের করা
  const initialBox = new THREE.Box3().setFromObject(model);
  const initialSize = initialBox.getSize(new THREE.Vector3());
  const maxDim = Math.max(initialSize.x, initialSize.y, initialSize.z);

  if (maxDim > 0) {
    const scaleFactor = targetSize / maxDim;
    model.scale.setScalar(scaleFactor);
  }

  // ২. স্কেল করার পর নতুন মাপ ও সেন্টার বের করে (0, 0, 0)-তে আনা
  model.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(model);
  const center = scaledBox.getCenter(new THREE.Vector3());

  model.position.x = -center.x + offset.x;
  model.position.z = -center.z + offset.z;
  model.position.y = -scaledBox.min.y + offset.y; // মডেলের নিচের অংশ একদম y = 0 গ্রাউন্ডে বসবে

  // ফাইনাল মাপ রিটার্ন করা (ক্যামেরা সেট করার কাজে লাগবে)
  model.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(model);
  return finalBox.getSize(new THREE.Vector3());
}

/**
 * ডিগ্রি থেকে রেডিয়ানে রূপান্তর (রোটেশন অ্যানিমেশনের জন্য)
 */
export function degToRad(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * স্মুথ অ্যানিমেশনের জন্য Linear Interpolation (Lerp)
 */
export function lerp(start, end, alpha) {
  return start + (end - start) * alpha;
}