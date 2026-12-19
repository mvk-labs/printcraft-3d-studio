import * as THREE from 'three';

export function exportPartsToBinaryStl(parts) {
  let totalTris = 0;
  const prepared = [];

  for (const part of parts) {
    if (!part || !part.geometry) continue;
    const geom = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
    const pos = geom.getAttribute('position');
    if (!pos) continue;
    const triCount = Math.floor(pos.count / 3);
    totalTris += triCount;
    prepared.push({ pos, triCount });
  }

  const bufferLength = 84 + totalTris * 50;
  const arrayBuffer = new ArrayBuffer(bufferLength);
  const view = new DataView(arrayBuffer);

  const header = 'PrintCraft 3D Studio - Binary STL (mm, Z-up)';
  for (let i = 0; i < 80; i++) {
    view.setUint8(i, i < header.length ? header.charCodeAt(i) : 32);
  }
  view.setUint32(80, totalTris, true);

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const normal = new THREE.Vector3();

  let offset = 84;
  for (const { pos, triCount } of prepared) {
    for (let i = 0; i < triCount; i++) {
      const idx = i * 3;
      a.fromBufferAttribute(pos, idx);
      b.fromBufferAttribute(pos, idx + 1);
      c.fromBufferAttribute(pos, idx + 2);

      ab.subVectors(b, a);
      ac.subVectors(c, a);
      normal.crossVectors(ab, ac).normalize();

      view.setFloat32(offset, normal.x, true);
      view.setFloat32(offset + 4, normal.y, true);
      view.setFloat32(offset + 8, normal.z, true);
      offset += 12;

      for (const v of [a, b, c]) {
        view.setFloat32(offset, v.x, true);
        view.setFloat32(offset + 4, v.y, true);
        view.setFloat32(offset + 8, v.z, true);
        offset += 12;
      }

      view.setUint16(offset, 0, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'application/octet-stream' });
}
