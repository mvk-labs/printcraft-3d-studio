import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

const loader = new SVGLoader();

export const BUILTIN_ICONS = {
  none: '',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M6 4l15 8-15 8V4z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/></svg>',
  music: '<svg viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z"/></svg>',
  crown: '<svg viewBox="0 0 24 24"><path d="M3 18h18v2H3v-2zm0-2l-1-9 5.5 4L12 4l4.5 7L22 7l-1 9H3z"/></svg>',
  paw: '<svg viewBox="0 0 24 24"><circle cx="7" cy="8" r="2.2"/><circle cx="12" cy="6" r="2.2"/><circle cx="17" cy="8" r="2.2"/><path d="M12 11c-3.5 0-6 2.6-6 5.5 0 1.9 1.4 3 3.2 3 1 0 1.8-.4 2.8-.4s1.8.4 2.8.4c1.8 0 3.2-1.1 3.2-3 0-2.9-2.5-5.5-6-5.5z"/></svg>',
};

export function svgStringToShapes(svgText, targetMaxSizeMm = 12, flipY = true, skipBackgroundRect = false) {
  if (!svgText || !svgText.trim()) return { shapes: [], width: 0, height: 0 };
  const data = loader.parse(svgText);
  const rawShapes = [];

  for (const path of data.paths) {
    const fill = path.userData && path.userData.style && path.userData.style.fill;
    if (fill === 'none') continue;
    const shapes = SVGLoader.createShapes(path);
    for (const s of shapes) {
      rawShapes.push(s);
    }
  }

  if (!rawShapes.length) return { shapes: [], width: 0, height: 0 };

  // Compute raw bounds
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const shapeBounds = rawShapes.map((s) => {
    let sx0 = Infinity, sy0 = Infinity, sx1 = -Infinity, sy1 = -Infinity;
    for (const p of s.getPoints(10)) {
      const py = flipY ? -p.y : p.y;
      if (p.x < sx0) sx0 = p.x;
      if (py < sy0) sy0 = py;
      if (p.x > sx1) sx1 = p.x;
      if (py > sy1) sy1 = py;
    }
    return { s, sx0, sy0, sx1, sy1, area: (sx1 - sx0) * (sy1 - sy0) };
  });

  // Optionally drop full-canvas background rect (useful for Spotify scannables SVG which has a background rect!)
  let filtered = shapeBounds;
  if (skipBackgroundRect && shapeBounds.length > 1) {
    const maxArea = Math.max(...shapeBounds.map((b) => b.area));
    filtered = shapeBounds.filter((b) => b.area < maxArea * 0.85);
    if (!filtered.length) filtered = shapeBounds;
  }

  for (const b of filtered) {
    if (b.sx0 < minX) minX = b.sx0;
    if (b.sy0 < minY) minY = b.sy0;
    if (b.sx1 > maxX) maxX = b.sx1;
    if (b.sy1 > maxY) maxY = b.sy1;
  }

  const rawW = Math.max(0.001, maxX - minX);
  const rawH = Math.max(0.001, maxY - minY);
  const scale = targetMaxSizeMm / Math.max(rawW, rawH);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const transformPath = (srcPts) => {
    return srcPts.map((p) => {
      const py = flipY ? -p.y : p.y;
      return new THREE.Vector2((p.x - cx) * scale, (py - cy) * scale);
    });
  };

  const outShapes = filtered.map((b) => {
    const pts = transformPath(b.s.getPoints(12));
    const ns = new THREE.Shape(pts);
    if (b.s.holes) {
      for (const h of b.s.holes) {
        ns.holes.push(new THREE.Path(transformPath(h.getPoints(12))));
      }
    }
    return ns;
  });

  return {
    shapes: outShapes,
    width: rawW * scale,
    height: rawH * scale,
  };
}
