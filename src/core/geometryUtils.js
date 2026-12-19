import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function roundedRectShape(width, height, radius, cx = 0, cy = 0) {
  const w = Math.max(0.2, width);
  const h = Math.max(0.2, height);
  const r = Math.min(Math.max(0, radius), w / 2 - 0.01, h / 2 - 0.01);
  const x = cx - w / 2;
  const y = cy - h / 2;

  const s = new THREE.Shape();
  if (r <= 0.01) {
    s.moveTo(x, y);
    s.lineTo(x + w, y);
    s.lineTo(x + w, y + h);
    s.lineTo(x, y + h);
    s.closePath();
    return s;
  }
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  s.closePath();
  return s;
}

export function roundedRectHolePath(width, height, radius, cx = 0, cy = 0) {
  const w = Math.max(0.2, width);
  const h = Math.max(0.2, height);
  const r = Math.min(Math.max(0, radius), w / 2 - 0.01, h / 2 - 0.01);
  const x = cx - w / 2;
  const y = cy - h / 2;
  const p = new THREE.Path();
  // Clockwise for holes inside CCW outer shapes
  if (r <= 0.01) {
    p.moveTo(x, y);
    p.lineTo(x, y + h);
    p.lineTo(x + w, y + h);
    p.lineTo(x + w, y);
    p.closePath();
    return p;
  }
  p.moveTo(x + r, y);
  p.absarc(x + r, y + r, r, Math.PI * 1.5, Math.PI, true);
  p.lineTo(x, y + h - r);
  p.absarc(x + r, y + h - r, r, Math.PI, Math.PI / 2, true);
  p.lineTo(x + w - r, y + h);
  p.absarc(x + w - r, y + h - r, r, Math.PI / 2, 0, true);
  p.lineTo(x + w, y + r);
  p.absarc(x + w - r, y + r, r, 0, -Math.PI / 2, true);
  p.closePath();
  return p;
}

export function circleShape(radius, cx = 0, cy = 0, segments = 48) {
  const s = new THREE.Shape();
  s.absarc(cx, cy, Math.max(0.2, radius), 0, Math.PI * 2, false);
  s.closePath();
  return s;
}

export function circleHolePath(radius, cx = 0, cy = 0) {
  const p = new THREE.Path();
  p.absarc(cx, cy, Math.max(0.15, radius), 0, Math.PI * 2, true);
  p.closePath();
  return p;
}

export function polygonShape(sides, radius, cx = 0, cy = 0, rotDeg = 0) {
  const s = new THREE.Shape();
  const n = Math.max(3, Math.round(sides));
  const radOffset = (rotDeg * Math.PI) / 180;
  for (let i = 0; i < n; i++) {
    const a = radOffset + (i * Math.PI * 2) / n;
    const x = cx + radius * Math.cos(a);
    const y = cy + radius * Math.sin(a);
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

export function polygonHolePath(sides, radius, cx = 0, cy = 0, rotDeg = 0) {
  const p = new THREE.Path();
  const n = Math.max(3, Math.round(sides));
  const radOffset = (rotDeg * Math.PI) / 180;
  for (let i = 0; i < n; i++) {
    const a = radOffset - (i * Math.PI * 2) / n;
    const x = cx + radius * Math.cos(a);
    const y = cy + radius * Math.sin(a);
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

function starPoints(outerRadius, innerRadius, points = 5, cx = 0, cy = 0) {
  const pts = [];
  const total = Math.max(3, Math.round(points)) * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const a = Math.PI / 2 + (i * Math.PI * 2) / total;
    pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
  }
  return pts;
}

export function starShape(outerRadius, innerRadius = outerRadius * 0.52, points = 5, cx = 0, cy = 0) {
  const pts = starPoints(outerRadius, innerRadius, points, cx, cy);
  if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
  const s = new THREE.Shape(pts);
  s.closePath();
  return s;
}

export function starHolePath(outerRadius, innerRadius = outerRadius * 0.52, points = 5, cx = 0, cy = 0) {
  const pts = starPoints(outerRadius, innerRadius, points, cx, cy);
  if (!THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
  const p = new THREE.Path(pts);
  p.closePath();
  return p;
}

export function heartPoints(width, cx = 0, cy = 0, steps = 64) {
  const scale = width / 34;
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push(new THREE.Vector2(cx + hx * scale, cy + (hy + 2.2) * scale));
  }
  return pts;
}

export function heartShape(width, cx = 0, cy = 0) {
  const pts = heartPoints(width, cx, cy, 64);
  // Outer THREE.Shape must be counter-clockwise in XY
  if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
  const s = new THREE.Shape(pts);
  s.closePath();
  return s;
}

export function heartHolePath(width, cx = 0, cy = 0) {
  const pts = heartPoints(width, cx, cy, 64);
  // Hole THREE.Path must be clockwise in XY
  if (!THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
  const p = new THREE.Path(pts);
  p.closePath();
  return p;
}

export function extrudeShapes(shapes, depth, zOffset = 0, curveSegments = 20, bevelSize = 0) {
  const arr = Array.isArray(shapes) ? shapes : [shapes];
  if (!arr.length || depth <= 0.001) return null;
  const opts = {
    depth: Math.max(0.05, depth),
    curveSegments,
    bevelEnabled: bevelSize > 0.001,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: bevelSize > 0.001 ? 2 : 0,
  };
  const geom = new THREE.ExtrudeGeometry(arr, opts);
  if (zOffset !== 0) {
    geom.translate(0, 0, zOffset);
  }
  geom.computeVertexNormals();
  return geom;
}

export function createBox(width, height, depth, cx = 0, cy = 0, zBottom = 0) {
  const g = new THREE.BoxGeometry(Math.max(0.05, width), Math.max(0.05, height), Math.max(0.05, depth));
  g.translate(cx, cy, zBottom + depth / 2);
  return g;
}

export function createCylinder(radiusTop, radiusBottom, height, cx = 0, cy = 0, zBottom = 0, radialSegs = 40) {
  const g = new THREE.CylinderGeometry(radiusTop, radiusBottom, Math.max(0.05, height), radialSegs);
  g.rotateX(Math.PI / 2); // Align cylinder along Z axis
  g.translate(cx, cy, zBottom + height / 2);
  return g;
}

export function safeMerge(geometries) {
  const valid = (geometries || [])
    .filter(Boolean)
    .map((g) => {
      const nonIdx = g.index ? g.toNonIndexed() : g.clone();
      // Keep only position and normal so mergeGeometries never rejects mismatched UVs
      for (const attr of Object.keys(nonIdx.attributes)) {
        if (attr !== 'position' && attr !== 'normal') {
          nonIdx.deleteAttribute(attr);
        }
      }
      if (!nonIdx.attributes.normal) nonIdx.computeVertexNormals();
      return nonIdx;
    });

  if (!valid.length) return null;
  if (valid.length === 1) return valid[0];
  const merged = mergeGeometries(valid, false);
  valid.forEach((g) => g.dispose());
  return merged;
}

export function computePartsBounds(parts) {
  const box = new THREE.Box3();
  for (const part of parts) {
    if (!part || !part.geometry) continue;
    part.geometry.computeBoundingBox();
    if (part.geometry.boundingBox) {
      box.union(part.geometry.boundingBox);
    }
  }
  return box;
}
