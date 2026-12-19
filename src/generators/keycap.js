import * as THREE from 'three';
import {
  circleShape,
  createBox,
  extrudeShapes,
  roundedRectHolePath,
  roundedRectShape,
  safeMerge,
} from '../core/geometryUtils.js';
import { BUILTIN_ICONS, svgStringToShapes } from '../core/svgEngine.js';

export function buildMxStemGeometry(stemTopZ, stemLength) {
  // Exact Cherry MX cross stem (+) built from circular collar with cross hole
  const outerR = 2.72;
  const crossLen = 4.1;
  const crossThick = 1.25;
  const hw = crossLen / 2;
  const ht = crossThick / 2;

  const s = circleShape(outerR, 0, 0, 32);
  // Clockwise 12-point cross hole path
  const p = new THREE.Path();
  p.moveTo(-ht, hw);
  p.lineTo(-ht, ht);
  p.lineTo(-hw, ht);
  p.lineTo(-hw, -ht);
  p.lineTo(-ht, -ht);
  p.lineTo(-ht, -hw);
  p.lineTo(ht, -hw);
  p.lineTo(ht, -ht);
  p.lineTo(hw, -ht);
  p.lineTo(hw, ht);
  p.lineTo(ht, ht);
  p.lineTo(ht, hw);
  p.closePath();
  s.holes.push(p);

  const zStart = Math.max(0.2, stemTopZ - stemLength);
  return extrudeShapes(s, stemTopZ - zStart, zStart, 16);
}

function roundedRectLoop(width, depth, radius, cornerSegs = 8) {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw * 0.48, hd * 0.48);
  const corners = [
    { cx: hw - r, cy: hd - r, a0: 0, a1: Math.PI / 2 },
    { cx: -hw + r, cy: hd - r, a0: Math.PI / 2, a1: Math.PI },
    { cx: -hw + r, cy: -hd + r, a0: Math.PI, a1: Math.PI * 1.5 },
    { cx: hw - r, cy: -hd + r, a0: Math.PI * 1.5, a1: Math.PI * 2 },
  ];
  const pts = [];
  for (const c of corners) {
    for (let i = 0; i <= cornerSegs; i++) {
      const a = c.a0 + ((c.a1 - c.a0) * i) / cornerSegs;
      pts.push([c.cx + Math.cos(a) * r, c.cy + Math.sin(a) * r]);
    }
  }
  return pts;
}

export function buildKeycapShellGeometry(width, depth, height, wall, topDeck, profile = 'standard') {
  // Smooth lofted hollow shell from base (Z=0) to top (Z=height) supporting Standard, Low, Round, and Round Tapered profiles
  const isRound = profile === 'round' || profile === 'roundTaper';
  const isSquareWall = profile === 'flatSquare';
  const taper = isSquareWall ? 0.6 : profile === 'round' ? 0.5 : Math.min(2.4, width * 0.13, depth * 0.13);
  const topW = Math.max(6, width - taper * 2);
  const topD = Math.max(6, depth - taper * 2);
  const effH = profile === 'low' ? Math.min(height, 6.2) : height;
  const cavityH = Math.max(1.8, effH - topDeck);

  const loopFn = (w, d, r) => isRound ? roundedRectLoop(w, d, Math.min(w, d) * 0.495, 8) : roundedRectLoop(w, d, r, 8);
  const outerBot = loopFn(width, depth, 2.2);
  const outerTop = loopFn(topW, topD, 1.4);
  const innerBot = loopFn(Math.max(4, width - wall * 2), Math.max(4, depth - wall * 2), Math.max(0.5, 2.2 - wall * 0.6));
  const innerTop = loopFn(Math.max(3, topW - wall * 2), Math.max(3, topD - wall * 2), Math.max(0.4, 1.4 - wall * 0.5));

  const N = outerBot.length;
  const pos = [];
  const pushTri = (a, b, c) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;

    // 1. Outer sloped wall (facing outward)
    const ob0 = [outerBot[i][0], outerBot[i][1], 0];
    const ob1 = [outerBot[j][0], outerBot[j][1], 0];
    const ot0 = [outerTop[i][0], outerTop[i][1], effH];
    const ot1 = [outerTop[j][0], outerTop[j][1], effH];
    pushTri(ob0, ob1, ot1);
    pushTri(ob0, ot1, ot0);

    // 2. Inner hollow cavity wall (facing inward)
    const ib0 = [innerBot[i][0], innerBot[i][1], 0];
    const ib1 = [innerBot[j][0], innerBot[j][1], 0];
    const it0 = [innerTop[i][0], innerTop[i][1], cavityH];
    const it1 = [innerTop[j][0], innerTop[j][1], cavityH];
    pushTri(ib0, it1, ib1);
    pushTri(ib0, it0, it1);

    // 3. Bottom rim at Z=0 (facing -Z)
    pushTri(ob0, ib0, ib1);
    pushTri(ob0, ib1, ob1);

    // 4. Top deck at Z=effH (facing +Z)
    pushTri([0, 0, effH], ot0, ot1);

    // 5. Cavity ceiling at Z=cavityH (facing -Z)
    pushTri([0, 0, cavityH], it1, it0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();

  return { geoms: [geo], topW, topD, topZ: effH };
}

export const keycapGenerator = {
  id: 'keycap',
  defaults: {
    profile: 'standard',
    unit: '1',
    height: 9.2,
    wall: 1.5,
    homingBump: 'none',
    legendMode: 'text',
    legendStyle: 'raised',
    text: 'ESC',
    icon: 'star',
    customSvg: '',
    fontId: 'Poppins-Bold.ttf',
    legendSize: 5.2,
    legendHeight: 0.6,
    baseColor: '#1e293b',
    legendColor: '#f43f5e',
  },

  schema(i18n, fontList) {
    const tr = i18n.lang === 'tr';
    return [
      {
        key: 'profile',
        type: 'select',
        label: tr ? 'Tuş Profili' : 'Keycap Profile',
        options: [
          { value: 'standard', label: tr ? 'Standart Eğimli' : 'Standard Tapered' },
          { value: 'low', label: tr ? 'Düşük Profil (Low 6.2mm)' : 'Low Profile (6.2mm)' },
          { value: 'roundTaper', label: tr ? 'Yuvarlak Konik (DSA/SA)' : 'Round Tapered' },
          { value: 'round', label: tr ? 'Yuvarlak Düz' : 'Round Cylinder' },
          { value: 'flatSquare', label: tr ? 'Kare Dik' : 'Square Block' },
        ],
      },
      {
        key: 'unit',
        type: 'select',
        label: tr ? 'Tuş Boyutu (U)' : 'Keycap Size (U)',
        options: [
          { value: '1', label: '1U (18.1 × 18.1 mm)' },
          { value: '1.25', label: '1.25U (Ctrl / Alt)' },
          { value: '1.5', label: '1.5U (Tab)' },
          { value: '1.75', label: '1.75U (Caps Lock)' },
          { value: '2', label: '2U (3 Stem - Backspace)' },
          { value: '2s1', label: '2U (1 Stem - POS)' },
          { value: '2.25', label: '2.25U (Enter / L-Shift)' },
          { value: '2.75', label: '2.75U (R-Shift)' },
          { value: '6', label: '6U (Spacebar)' },
          { value: '6.25', label: '6.25U (Spacebar)' },
          { value: '6.5', label: '6.5U (Spacebar)' },
        ],
      },
      { key: 'height', type: 'range', label: tr ? 'Yükseklik (mm)' : 'Height (mm)', min: 6.5, max: 14, step: 0.2 },
      { key: 'wall', type: 'range', label: tr ? 'Duvar Kalınlığı (mm)' : 'Wall Thickness (mm)', min: 1.1, max: 2.4, step: 0.1 },
      {
        key: 'homingBump',
        type: 'select',
        label: tr ? 'F/J Hizalama Çıkıntısı' : 'Homing Bump (F/J)',
        options: [
          { value: 'none', label: tr ? 'Yok' : 'None' },
          { value: 'bar', label: tr ? 'Çizgi (Bar)' : 'Homing Bar' },
          { value: 'dot', label: tr ? 'Nokta (Dot)' : 'Homing Dot' },
        ],
      },
      {
        key: 'legendStyle',
        type: 'select',
        label: tr ? 'Simge / Yazı Stili' : 'Legend Relief Style',
        options: [
          { value: 'raised', label: tr ? 'Kabartma (Üstte)' : 'Raised' },
          { value: 'flush', label: tr ? 'Düz Gömülü (Çok Renkli)' : 'Flush Multi-Color Inlay' },
        ],
      },
      {
        key: 'legendMode',
        type: 'select',
        label: tr ? 'Üst Simge / Yazı Modu' : 'Legend Type',
        options: [
          { value: 'text', label: tr ? 'Yazı (Metin)' : 'Text' },
          { value: 'icon', label: tr ? 'Hazır İkon' : 'Built-in Icon' },
          { value: 'svg', label: tr ? 'Özel SVG Yükle' : 'Custom SVG' },
        ],
      },
      { key: 'text', type: 'text', label: tr ? 'Tuş Yazısı' : 'Key Legend Text' },
      { key: 'fontId', type: 'select', label: tr ? 'Yazı Tipi' : 'Font', options: fontList.map((f) => ({ value: f.id, label: f.name })) },
      {
        key: 'icon',
        type: 'select',
        label: tr ? 'Hazır İkon' : 'Built-in Icon',
        options: Object.keys(BUILTIN_ICONS)
          .filter((k) => k !== 'none')
          .map((k) => ({ value: k, label: k.toUpperCase() })),
      },
      { key: 'customSvg', type: 'file', accept: '.svg', label: i18n.t('uploadSvg') },
      { key: 'legendSize', type: 'range', label: tr ? 'Simge / Yazı Boyutu (mm)' : 'Legend Size (mm)', min: 3, max: 11, step: 0.2 },
      { key: 'legendHeight', type: 'range', label: tr ? 'Kabartma Yüksekliği (mm)' : 'Legend Height (mm)', min: 0.2, max: 1.5, step: 0.1 },
      { key: 'baseColor', type: 'color', label: i18n.t('colorBase') },
      { key: 'legendColor', type: 'color', label: i18n.t('colorText') },
    ];
  },

  async build(p, ctx) {
    const rawUnit = String(p.unit || '1');
    const isOneStem2U = rawUnit === '2s1';
    const u = isOneStem2U ? 2 : Number(rawUnit);
    const W = 19.05 * u - 0.95;
    const D = 18.1;
    const H = Number(p.height);
    const wall = Number(p.wall);
    const topDeck = 1.6;

    const { geoms, topW, topD, topZ } = buildKeycapShellGeometry(W, D, H, wall, topDeck, p.profile || 'standard');
    const stemLen = Math.min(topZ - topDeck, 5.6);
    geoms.push(buildMxStemGeometry(topZ - topDeck + 0.1, stemLen));

    // Stabilizer stems for >= 2U unless 1-stem POS mode
    if (u >= 2 && !isOneStem2U) {
      const stabDist = u >= 6 ? 50 : 11.9;
      for (const sx of [-stabDist, stabDist]) {
        const st = buildMxStemGeometry(topZ - topDeck + 0.1, stemLen);
        st.translate(sx, 0, 0);
        geoms.push(st);
      }
    }

    if (p.homingBump === 'bar') {
      geoms.push(createBox(5.2, 0.9, 0.55, 0, -topD * 0.34, topZ));
    } else if (p.homingBump === 'dot') {
      geoms.push(extrudeShapes(circleShape(0.85, 0, -topD * 0.34, 16), 0.55, topZ, 12));
    }

    const parts = [{ name: 'Keycap Body', color: p.baseColor, geometry: safeMerge(geoms) }];

    const maxLegend = Math.min(Number(p.legendSize), topW - 2.5, topD - 2.5);
    let legendShapes = [];
    if (p.legendMode === 'text' && p.text && p.text.trim()) {
      const font = await ctx.fontEngine.loadFont(p.fontId);
      legendShapes = ctx.fontEngine.fitTextShapes(font, p.text, maxLegend, topW - 2.2, topD - 2.2, 0.2).shapes;
    } else if (p.legendMode === 'icon' && BUILTIN_ICONS[p.icon]) {
      legendShapes = svgStringToShapes(BUILTIN_ICONS[p.icon], maxLegend).shapes;
    } else if (p.legendMode === 'svg' && p.customSvg) {
      legendShapes = svgStringToShapes(p.customSvg, maxLegend).shapes;
    }

    if (legendShapes.length) {
      const legH = Number(p.legendHeight);
      const legZ = p.legendStyle === 'flush' ? Math.max(H - topDeck + 0.2, topZ - legH) : topZ;
      parts.push({
        name: 'Legend',
        color: p.legendColor,
        geometry: extrudeShapes(legendShapes, legH, legZ, 14),
      });
    }

    return parts;
  },
};
