import * as THREE from 'three';
import {
  circleHolePath,
  circleShape,
  createBox,
  extrudeShapes,
  roundedRectShape,
  safeMerge,
} from '../core/geometryUtils.js';
import { translateShapes } from '../core/fontEngine.js';
import { BUILTIN_ICONS, svgStringToShapes } from '../core/svgEngine.js';

function makeArcSlotPath(cx, cy, radius, midAngle, halfSpan, halfThick, tiltRad = -0.14) {
  const segs = 12;
  const pts = [];
  const rOut = radius + halfThick;
  const rIn = Math.max(0.4, radius - halfThick);

  // Trace outer arc CCW (left->right) -> endcap -> inner arc CW (right->left) -> start endcap
  // Overall loop orientation in 2D: check later with ShapeUtils.isClockWise so it cuts a hole cleanly
  const aStart = midAngle + halfSpan;
  const aEnd = midAngle - halfSpan;

  for (let i = 0; i <= segs; i++) {
    const a = aStart + ((aEnd - aStart) * i) / segs;
    pts.push([cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut]);
  }
  for (let i = 0; i <= 6; i++) {
    const a = aEnd + (Math.PI * i) / 6;
    const capCx = cx + Math.cos(aEnd) * radius;
    const capCy = cy + Math.sin(aEnd) * radius;
    pts.push([capCx + Math.cos(aEnd - Math.PI / 2 + (Math.PI * i) / 6) * halfThick, capCy + Math.sin(aEnd - Math.PI / 2 + (Math.PI * i) / 6) * halfThick]);
  }
  for (let i = 0; i <= segs; i++) {
    const a = aEnd + ((aStart - aEnd) * i) / segs;
    pts.push([cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn]);
  }
  for (let i = 0; i <= 6; i++) {
    const capCx = cx + Math.cos(aStart) * radius;
    const capCy = cy + Math.sin(aStart) * radius;
    pts.push([capCx + Math.cos(aStart + Math.PI / 2 + (Math.PI * i) / 6) * halfThick, capCy + Math.sin(aStart + Math.PI / 2 + (Math.PI * i) / 6) * halfThick]);
  }

  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);
  const rotPts = pts.map(([x, y]) => new THREE.Vector2(x * cosT - y * sinT, x * sinT + y * cosT));
  // Hole path must be clockwise (opposite of CCW circleShape)
  if (!THREE.ShapeUtils.isClockWise(rotPts)) rotPts.reverse();
  const path = new THREE.Path();
  path.moveTo(rotPts[0].x, rotPts[0].y);
  for (let i = 1; i < rotPts.length; i++) path.lineTo(rotPts[i].x, rotPts[i].y);
  path.closePath();
  return path;
}

function makeSoundwaveBadgeShapes(diameter) {
  const R = diameter / 2;
  const badge = circleShape(R, 0, 0, 36);
  const cy = -R * 1.15;
  const mid = Math.PI / 2;
  badge.holes.push(makeArcSlotPath(0, cy, R * 1.58, mid, 0.34, R * 0.085));
  badge.holes.push(makeArcSlotPath(0, cy, R * 1.24, mid, 0.35, R * 0.075));
  badge.holes.push(makeArcSlotPath(0, cy, R * 0.92, mid, 0.36, R * 0.068));
  return [badge];
}

function deterministicBars(seedStr, count = 23) {
  let h = 2166136261;
  const s = String(seedStr || 'PrintCraft');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const bars = [];
  for (let i = 0; i < count; i++) {
    h ^= i + 0x9e3779b9;
    h = Math.imul(h, 0x85ebca6b);
    const norm = ((h >>> 0) % 100) / 100;
    bars.push(0.28 + norm * 0.72);
  }
  bars[0] = 0.25;
  bars[Math.floor(count / 2)] = 1.0;
  bars[count - 1] = 0.25;
  return bars;
}

export const musicCodeGenerator = {
  id: 'musicCode',
  defaults: {
    spotifyUrl: '',
    fetchedSvg: '',
    fetchedTitle: '',
    badgeStyle: 'soundwave',
    labelText: 'EN SEVDİĞİM ŞARKI',
    showLabel: false,
    fontId: 'Poppins-Bold.ttf',
    tagLength: 78,
    tagWidth: 23,
    baseThickness: 2.6,
    barHeight: 1.0,
    cornerRadius: 6,
    addLoop: true,
    holeDia: 4.2,
    baseColor: '#111827',
    barColor: '#1db954',
  },

  schema(i18n, fontList) {
    const tr = i18n.lang === 'tr';
    return [
      {
        key: 'spotifyAction',
        type: 'spotifyFetch',
        label: tr ? 'Spotify Linki (Opsiyonel / İnternetle)' : 'Spotify Link (Optional / Online)',
        placeholder: 'https://open.spotify.com/track/...',
      },
      { key: 'fetchedSvg', type: 'file', accept: '.svg', label: i18n.t('uploadSvg') },
      {
        key: 'resetSvg',
        type: 'button',
        label: tr ? 'Ses Dalgası Moduna Dön (SVG Sıfırla)' : 'Reset to Waveform (Clear SVG)',
        onClick(state) {
          state.fetchedSvg = '';
          state.fetchedTitle = '';
        },
      },
      {
        key: 'badgeStyle',
        type: 'select',
        label: tr ? 'Çevrimdışı İkon' : 'Offline Emblem',
        options: [
          { value: 'soundwave', label: tr ? 'Ses Dalgası Rozeti (3 Yay)' : 'Soundwave Badge (3 Arcs)' },
          { value: 'music', label: tr ? 'Müzik Notası' : 'Music Note' },
        ],
      },
      { key: 'labelText', type: 'text', label: tr ? 'Özel Dalga / Etiket Yazısı' : 'Label / Waveform Seed' },
      { key: 'showLabel', type: 'checkbox', label: tr ? 'Altına Yazı Ekle' : 'Show Text Below Code' },
      { key: 'fontId', type: 'select', label: tr ? 'Yazı Tipi' : 'Font', options: fontList.map((f) => ({ value: f.id, label: f.name })) },
      { key: 'tagLength', type: 'range', label: tr ? 'Anahtarlık Uzunluğu (mm)' : 'Tag Length (mm)', min: 55, max: 110, step: 1 },
      { key: 'tagWidth', type: 'range', label: tr ? 'Anahtarlık Genişliği (mm)' : 'Tag Width (mm)', min: 16, max: 36, step: 0.5 },
      { key: 'baseThickness', type: 'range', label: tr ? 'Taban Kalınlığı (mm)' : 'Base Thickness (mm)', min: 1.6, max: 5, step: 0.2 },
      { key: 'barHeight', type: 'range', label: tr ? 'Kod Yüksekliği (mm)' : 'Code Height (mm)', min: 0.4, max: 2.2, step: 0.2 },
      { key: 'cornerRadius', type: 'range', label: tr ? 'Köşe Yuvarlama (mm)' : 'Corner Radius (mm)', min: 1, max: 12, step: 0.5 },
      {
        key: 'codeStyle',
        type: 'select',
        label: tr ? 'Kod Kabartma Stili' : 'Code Relief Style',
        options: [
          { value: 'raised', label: tr ? 'Kabartma (Üstte)' : 'Raised' },
          { value: 'flush', label: tr ? 'Düz Gömülü (Çok Renkli)' : 'Flush Multi-Color' },
        ],
      },
      {
        key: 'holePos',
        type: 'select',
        label: tr ? 'Anahtarlık Deliği' : 'Keychain Hole',
        options: [
          { value: 'left', label: tr ? 'Sol' : 'Left' },
          { value: 'right', label: tr ? 'Sağ' : 'Right' },
          { value: 'none', label: tr ? 'Yok' : 'None' },
        ],
      },
      { key: 'holeDia', type: 'range', label: tr ? 'Delik Çapı (mm)' : 'Hole Diameter (mm)', min: 2.5, max: 7, step: 0.2 },
      { key: 'baseColor', type: 'color', label: i18n.t('colorBase') },
      { key: 'barColor', type: 'color', label: i18n.t('colorText') },
    ];
  },

  async build(p, ctx) {
    const L = Number(p.tagLength);
    const W = Number(p.tagWidth);
    const baseT = Number(p.baseThickness);
    const barH = Number(p.barHeight);
    const r = Math.min(Number(p.cornerRadius), W / 2 - 0.5);
    const holeR = Number(p.holeDia) / 2;

    const baseShape = roundedRectShape(L, W, r, 0, 0);
    const holePos = p.holePos || (p.addLoop === false ? 'none' : 'left');
    let holeX = 0;
    let contentShiftX = 0;
    if (holePos === 'left') {
      holeX = -L / 2 + holeR + 3.0;
      baseShape.holes.push(circleHolePath(holeR, holeX, 0));
      contentShiftX = (holeR + 3.0) * 0.55;
    } else if (holePos === 'right') {
      holeX = L / 2 - holeR - 3.0;
      baseShape.holes.push(circleHolePath(holeR, holeX, 0));
      contentShiftX = -(holeR + 3.0) * 0.55;
    }

    const parts = [{ name: 'Tag Base', color: p.baseColor, geometry: extrudeShapes(baseShape, baseT, 0, 24) }];

    const codeGeoms = [];
    const usableW = L - (holePos !== 'none' ? holeR * 2 + 10 : 8);
    const codeY = p.showLabel ? W * 0.14 : 0;

    const maxCodeH = p.showLabel ? W * 0.48 : W * 0.72;
    const codeZ = p.codeStyle === 'flush' ? Math.max(0.4, baseT - barH) : baseT;

    if (p.fetchedSvg && p.fetchedSvg.includes('<svg')) {
      let parsed = svgStringToShapes(p.fetchedSvg, usableW, true, true);
      if (parsed.shapes.length && parsed.height > maxCodeH) {
        parsed = svgStringToShapes(p.fetchedSvg, usableW * (maxCodeH / parsed.height), true, true);
      }
      if (parsed.shapes.length) {
        translateShapes(parsed.shapes, contentShiftX, codeY);
        codeGeoms.push(extrudeShapes(parsed.shapes, barH, codeZ, 14));
      }
    } else {
      // 100% offline emblem (3-arc soundwave badge or music note) + deterministic waveform bars
      const iconSize = Math.min(W * 0.56, 12.5);
      const iconShapes = p.badgeStyle === 'music'
        ? svgStringToShapes(BUILTIN_ICONS.music, iconSize).shapes
        : makeSoundwaveBadgeShapes(iconSize);
      if (iconShapes.length) {
        translateShapes(iconShapes, contentShiftX - usableW / 2 + iconSize / 2, codeY);
        codeGeoms.push(extrudeShapes(iconShapes, barH, codeZ, 12));
      }

      const barAreaW = usableW - iconSize - 4;
      const bars = deterministicBars(p.labelText, 23);
      const pitch = barAreaW / bars.length;
      const barW = pitch * 0.56;
      const maxBarH = p.showLabel ? W * 0.45 : W * 0.62;
      const startX = contentShiftX - usableW / 2 + iconSize + 4;

      for (let i = 0; i < bars.length; i++) {
        const bh = Math.max(2.2, maxBarH * bars[i]);
        const bx = startX + (i + 0.5) * pitch;
        const barShape = roundedRectShape(barW, bh, barW * 0.48, bx, codeY);
        codeGeoms.push(extrudeShapes(barShape, barH, codeZ, 8));
      }
    }

    if (p.showLabel && p.labelText && p.labelText.trim()) {
      const font = await ctx.fontEngine.loadFont(p.fontId);
      const { shapes } = ctx.fontEngine.fitTextShapes(font, p.labelText, Math.min(5.2, W * 0.22), usableW, W * 0.28, 0.2);
      if (shapes.length) {
        translateShapes(shapes, contentShiftX, -W * 0.26);
        codeGeoms.push(extrudeShapes(shapes, barH, codeZ, 12));
      }
    }

    if (codeGeoms.length) {
      parts.push({ name: 'Code & Label', color: p.barColor, geometry: safeMerge(codeGeoms) });
    }

    return parts;
  },
};
