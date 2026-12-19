import * as THREE from 'three';
import opentype from 'opentype.js';

export class FontEngine {
  constructor() {
    this.manifest = [];
    this.cache = new Map();
    this.customFonts = new Map();
  }

  async init() {
    try {
      const res = await fetch('./fonts/manifest.json');
      this.manifest = await res.json();
    } catch {
      this.manifest = [];
    }
    return this.manifest;
  }

  getList() {
    const builtIn = this.manifest.map((f) => ({
      id: f.file,
      name: f.turkishOk ? f.name : `${f.name} (EN)`,
      turkishOk: f.turkishOk,
    }));
    const custom = Array.from(this.customFonts.keys()).map((id) => ({
      id,
      name: `★ ${id}`,
      turkishOk: true,
    }));
    return [...custom, ...builtIn];
  }

  async loadFont(fontId) {
    if (this.customFonts.has(fontId)) return this.customFonts.get(fontId);
    if (this.cache.has(fontId)) return this.cache.get(fontId);
    const res = await fetch(`./fonts/${encodeURIComponent(fontId)}`);
    if (!res.ok) throw new Error(`Font not found: ${fontId}`);
    const ab = await res.arrayBuffer();
    const font = opentype.parse(ab);
    this.cache.set(fontId, font);
    return font;
  }

  async registerCustomFont(fileName, arrayBuffer) {
    const font = opentype.parse(arrayBuffer);
    const id = fileName.replace(/\.(ttf|otf|woff)$/i, '');
    this.customFonts.set(id, font);
    return id;
  }

  textToShapes(font, text, fontSizeMm, letterSpacingMm = 0, lineHeightRatio = 1.2) {
    const str = String(text || '').trimEnd();
    if (!str || !font) return { shapes: [], width: 0, height: 0 };

    const lines = str.split(/\r?\n/).filter((l, idx, arr) => l.length > 0 || arr.length === 1);
    const scale = fontSizeMm / font.unitsPerEm;
    const allShapes = [];
    const lineHeight = fontSizeMm * lineHeightRatio;
    const lineWidths = [];

    // First pass: measure each line width for centering
    for (const line of lines) {
      let x = 0;
      const glyphs = font.stringToGlyphs(line);
      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        x += (g.advanceWidth || 0) * scale;
        if (i < glyphs.length - 1) {
          const kern = font.getKerningValue(g, glyphs[i + 1]) * scale;
          x += kern + letterSpacingMm;
        }
      }
      lineWidths.push(x);
    }

    const totalHeight = lines.length * lineHeight;
    const startY = ((lines.length - 1) * lineHeight) / 2 - fontSizeMm * 0.35;

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const glyphs = font.stringToGlyphs(line);
      let cursorX = -lineWidths[li] / 2;
      const cursorY = startY - li * lineHeight;

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        const path = g.getPath(0, 0, fontSizeMm);
        const shapePath = new THREE.ShapePath();

        for (const cmd of path.commands) {
          if (cmd.type === 'M') {
            shapePath.moveTo(cursorX + cmd.x, cursorY - cmd.y);
          } else if (cmd.type === 'L') {
            shapePath.lineTo(cursorX + cmd.x, cursorY - cmd.y);
          } else if (cmd.type === 'Q') {
            shapePath.quadraticCurveTo(
              cursorX + cmd.x1, cursorY - cmd.y1,
              cursorX + cmd.x, cursorY - cmd.y
            );
          } else if (cmd.type === 'C') {
            shapePath.bezierCurveTo(
              cursorX + cmd.x1, cursorY - cmd.y1,
              cursorX + cmd.x2, cursorY - cmd.y2,
              cursorX + cmd.x, cursorY - cmd.y
            );
          } else if (cmd.type === 'Z') {
            shapePath.currentPath.closePath();
          }
        }

        const glyphShapes = shapePath.toShapes(false);
        for (const s of glyphShapes) {
          allShapes.push(s);
        }

        cursorX += (g.advanceWidth || 0) * scale;
        if (i < glyphs.length - 1) {
          cursorX += font.getKerningValue(g, glyphs[i + 1]) * scale + letterSpacingMm;
        }
      }
    }

    // Center shapes accurately around (0, 0) using exact 2D bounding box
    const bounds = measureShapesBounds(allShapes);
    if (bounds) {
      const dx = -(bounds.minX + bounds.maxX) / 2;
      const dy = -(bounds.minY + bounds.maxY) / 2;
      translateShapes(allShapes, dx, dy);
      return {
        shapes: allShapes,
        width: bounds.maxX - bounds.minX,
        height: bounds.maxY - bounds.minY,
      };
    }

    return { shapes: allShapes, width: Math.max(...lineWidths, 0), height: totalHeight };
  }

  /**
   * Scales text down proportionally whenever its bounding box exceeds maxWidthMm or maxHeightMm.
   */
  fitTextShapes(font, text, desiredSizeMm, maxWidthMm, maxHeightMm = 0, letterSpacingMm = 0.2, lineSpacing = 1.18) {
    const initial = this.textToShapes(font, text, desiredSizeMm, letterSpacingMm, lineSpacing);
    if (!initial.shapes.length) return initial;
    const wRatio = maxWidthMm > 0 && initial.width > maxWidthMm ? maxWidthMm / initial.width : 1;
    const hRatio = maxHeightMm > 0 && initial.height > maxHeightMm ? maxHeightMm / initial.height : 1;
    const scale = Math.min(wRatio, hRatio);
    if (scale >= 0.999) return initial;
    return this.textToShapes(
      font,
      text,
      Math.max(1.2, desiredSizeMm * scale),
      letterSpacingMm * scale,
      lineSpacing
    );
  }
}

export function measureShapesBounds(shapes) {
  if (!shapes || !shapes.length) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of shapes) {
    const pts = s.getPoints(12);
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}

export function translateShapes(shapes, dx, dy) {
  if (!dx && !dy) return;
  const shiftCurve = (curves) => {
    for (const c of curves) {
      for (const prop of ['v0', 'v1', 'v2', 'v3']) {
        if (c[prop]) {
          c[prop].x += dx;
          c[prop].y += dy;
        }
      }
      if (typeof c.aX === 'number') {
        c.aX += dx;
        c.aY += dy;
      }
    }
  };
  for (const s of shapes) {
    shiftCurve(s.curves);
    if (s.holes) {
      for (const h of s.holes) shiftCurve(h.curves);
    }
  }
}

/**
 * Generates an organic smoothed contour silhouette (halo) around 2D shapes.
 * Optional extraDisk { x, y, r } merges a keyring ear smoothly into the outer boundary.
 */
export function shapesToHaloShapes(shapes, padMm = 3.4, extraDisk = null) {
  const b = measureShapesBounds(shapes);
  if (!b) return [];

  let minX = b.minX;
  let maxX = b.maxX;
  let minY = b.minY;
  let maxY = b.maxY;
  if (extraDisk) {
    minX = Math.min(minX, extraDisk.x - extraDisk.r);
    maxX = Math.max(maxX, extraDisk.x + extraDisk.r);
    minY = Math.min(minY, extraDisk.y - extraDisk.r);
    maxY = Math.max(maxY, extraDisk.y + extraDisk.r);
  }

  const pxPerMm = 6;
  const margin = padMm + 2.5;
  const wMm = maxX - minX + margin * 2;
  const hMm = maxY - minY + margin * 2;
  const W = Math.max(24, Math.ceil(wMm * pxPerMm));
  const H = Math.max(24, Math.ceil(hMm * pxPerMm));

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx2d = canvas.getContext('2d');
  ctx2d.clearRect(0, 0, W, H);
  ctx2d.fillStyle = '#ffffff';
  ctx2d.strokeStyle = '#ffffff';
  ctx2d.lineWidth = Math.max(1, padMm * 2 * pxPerMm);
  ctx2d.lineJoin = 'round';
  ctx2d.lineCap = 'round';

  const toPxX = (x) => (x - minX + margin) * pxPerMm;
  const toPxY = (y) => (maxY + margin - y) * pxPerMm;

  for (const s of shapes) {
    const pts = s.getPoints(10);
    if (pts.length < 3) continue;
    ctx2d.beginPath();
    ctx2d.moveTo(toPxX(pts[0].x), toPxY(pts[0].y));
    for (let i = 1; i < pts.length; i++) ctx2d.lineTo(toPxX(pts[i].x), toPxY(pts[i].y));
    ctx2d.closePath();
    ctx2d.fill();
    ctx2d.stroke();
  }

  if (extraDisk) {
    ctx2d.beginPath();
    ctx2d.arc(toPxX(extraDisk.x), toPxY(extraDisk.y), extraDisk.r * pxPerMm, 0, Math.PI * 2);
    ctx2d.fill();
  }

  const rgba = ctx2d.getImageData(0, 0, W, H).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && rgba[(y * W + x) * 4 + 3] >= 128;

  // Build directed boundary edges around solid pixels
  const edges = new Map();
  const addEdge = (x0, y0, x1, y1) => {
    const k = `${x0},${y0}`;
    let list = edges.get(k);
    if (!list) {
      list = [];
      edges.set(k, list);
    }
    list.push([x1, y1]);
  };

  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      if (!solid(x, y)) continue;
      if (!solid(x, y - 1)) addEdge(x, y, x + 1, y);
      if (!solid(x + 1, y)) addEdge(x + 1, y, x + 1, y + 1);
      if (!solid(x, y + 1)) addEdge(x + 1, y + 1, x, y + 1);
      if (!solid(x - 1, y)) addEdge(x, y + 1, x, y);
    }
  }

  // Extract closed loops
  const loops = [];
  for (const [startKey, list] of edges) {
    while (list.length) {
      const [sx, sy] = startKey.split(',').map(Number);
      const next = list.pop();
      const raw = [[sx, sy], next];
      let cur = next;
      let guard = W * H;
      while ((cur[0] !== sx || cur[1] !== sy) && guard-- > 0) {
        const curList = edges.get(`${cur[0]},${cur[1]}`);
        if (!curList || !curList.length) break;
        // Prefer straight/non-crossing continuation when multiple loops touch at a vertex
        const nx = curList.pop();
        raw.push(nx);
        cur = nx;
      }
      if (raw.length < 12) continue;

      // Convert pixel loop to millimeter loop
      let pts = raw.slice(0, -1).map(([px, py]) => [
        minX - margin + px / pxPerMm,
        maxY + margin - py / pxPerMm,
      ]);

      // 4 passes of Chaikin corner smoothing for silky organic contour
      for (let pass = 0; pass < 4; pass++) {
        const sm = [];
        for (let i = 0; i < pts.length; i++) {
          const p0 = pts[i];
          const p1 = pts[(i + 1) % pts.length];
          sm.push([0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]]);
          sm.push([0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1]]);
        }
        pts = sm;
      }

      // Decimate closely spaced points (< 0.35 mm)
      const dec = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const prev = dec[dec.length - 1];
        const dx = pts[i][0] - prev[0];
        const dy = pts[i][1] - prev[1];
        if (dx * dx + dy * dy >= 0.12) dec.push(pts[i]);
      }
      if (dec.length < 6) continue;

      // Signed area in XY (positive = CCW outer loop, negative = CW hole)
      let area2 = 0;
      for (let i = 0; i < dec.length; i++) {
        const a = dec[i];
        const c = dec[(i + 1) % dec.length];
        area2 += a[0] * c[1] - c[0] * a[1];
      }
      loops.push({ pts: dec, area: area2 / 2 });
    }
  }

  // In Y-up coords (since canvas Y is inverted), outer boundaries have area < 0 and holes have area > 0
  const outers = loops
    .filter((l) => l.area < -6)
    .sort((a, b) => a.area - b.area)
    .map((l) => ({ pts: [...l.pts].reverse(), area: -l.area }));
  const holes = loops
    .filter((l) => l.area > 4)
    .map((l) => ({ pts: [...l.pts].reverse(), area: -l.area }));
  if (!outers.length) return [];

  const result = outers.map((o) => {
    const sh = new THREE.Shape(o.pts.map(([x, y]) => new THREE.Vector2(x, y)));
    return { sh, pts: o.pts };
  });

  // Assign each large interior hole to the primary outer contour containing its first point
  for (const h of holes) {
    const testPt = h.pts[0];
    for (const o of result) {
      let inside = false;
      const poly = o.pts;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1];
        const xj = poly[j][0], yj = poly[j][1];
        if ((yi > testPt[1]) !== (yj > testPt[1]) && testPt[0] < ((xj - xi) * (testPt[1] - yi)) / (yj - yi) + xi) {
          inside = !inside;
        }
      }
      if (inside) {
        o.sh.holes.push(new THREE.Path(h.pts.map(([x, y]) => new THREE.Vector2(x, y))));
        break;
      }
    }
  }

  return result.map((r) => r.sh);
}
