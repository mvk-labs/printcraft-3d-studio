import * as THREE from 'three';
import {
  circleHolePath,
  circleShape,
  createBox,
  extrudeShapes,
  heartShape,
  polygonShape,
  roundedRectHolePath,
  roundedRectShape,
  safeMerge,
  starShape,
} from '../core/geometryUtils.js';
import { BUILTIN_ICONS, svgStringToShapes } from '../core/svgEngine.js';

function makeBaseShape(p, size, cx = 0, cy = 0) {
  if (p.shape === 'circle') return circleShape(size / 2, cx, cy);
  if (p.shape === 'hex') return polygonShape(6, size / 2, cx, cy, 30);
  if (p.shape === 'star') return starShape(size / 2, size * 0.25, 5, cx, cy);
  if (p.shape === 'heart') return heartShape(size, cx, cy);
  if (p.shape === 'rect') {
    const rw = Number(p.rectWidth || 60);
    const rh = Number(p.rectHeight || 36);
    return roundedRectShape(rw, rh, Math.min(6, rw * 0.15, rh * 0.15), cx, cy);
  }
  return roundedRectShape(size, size, Math.min(6, size * 0.18), cx, cy);
}

function buildImageReliefGeometry(imageGrid, maxSizeMm, reliefHeightMm, zBottom) {
  if (!imageGrid || !imageGrid.cells || !imageGrid.cells.length) return null;
  const { cols, rows, cells } = imageGrid;
  const cellW = maxSizeMm / cols;
  const cellH = maxSizeMm / rows;
  const boxes = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (cells[r * cols + c]) {
        const x = (c - cols / 2 + 0.5) * cellW;
        const y = (rows / 2 - r - 0.5) * cellH;
        boxes.push(createBox(cellW * 1.04, cellH * 1.04, reliefHeightMm, x, y, zBottom));
      }
    }
  }
  return safeMerge(boxes);
}

export const magnetGenerator = {
  id: 'magnet',
  defaults: {
    mode: 'magnet',
    shape: 'circle',
    size: 46,
    rectWidth: 64,
    rectHeight: 38,
    thickness: 4.2,
    mountStyle: 'openPocket',
    magnetShape: 'circle',
    magnetCount: '1',
    magnetDia: 10.2,
    magnetBlockW: 20,
    magnetBlockH: 10,
    magnetDepth: 2.2,
    artworkMode: 'icon',
    text: '3D',
    icon: 'paw',
    customSvg: '',
    imageGrid: null,
    fontId: 'Poppins-Bold.ttf',
    artworkSize: 22,
    reliefHeight: 1.0,
    sliderLength: 52,
    sliderWidth: 30,
    sliderClearance: 0.25,
    baseColor: '#1e293b',
    accentColor: '#f59e0b',
  },

  schema(i18n, fontList) {
    const tr = i18n.lang === 'tr';
    return [
      {
        key: 'mode',
        type: 'select',
        label: tr ? 'Mod' : 'Mode',
        options: [
          { value: 'magnet', label: tr ? 'Buzdolabı Magneti' : 'Fridge Magnet' },
          { value: 'slider', label: tr ? '2 Parçalı Manyetik Fidget Slider' : '2-Piece Magnetic Fidget Slider' },
        ],
      },
      {
        key: 'shape',
        type: 'select',
        label: tr ? 'Magnet Şekli' : 'Magnet Shape',
        options: [
          { value: 'circle', label: tr ? 'Yuvarlak' : 'Circle' },
          { value: 'square', label: tr ? 'Yuvarlatılmış Kare' : 'Rounded Square' },
          { value: 'rect', label: tr ? 'Dikdörtgen (En × Boy)' : 'Rectangle (W × H)' },
          { value: 'hex', label: tr ? 'Altıgen' : 'Hexagon' },
          { value: 'star', label: tr ? 'Yıldız' : 'Star' },
          { value: 'heart', label: tr ? 'Kalp' : 'Heart' },
        ],
      },
      { key: 'size', type: 'range', label: tr ? 'Magnet Boyutu (mm)' : 'Magnet Size (mm)', min: 24, max: 90, step: 1 },
      { key: 'rectWidth', type: 'range', label: tr ? 'Dikdörtgen En (mm)' : 'Rectangle Width (mm)', min: 30, max: 110, step: 1 },
      { key: 'rectHeight', type: 'range', label: tr ? 'Dikdörtgen Boy (mm)' : 'Rectangle Height (mm)', min: 20, max: 80, step: 1 },
      { key: 'thickness', type: 'range', label: tr ? 'Kalınlık (mm)' : 'Thickness (mm)', min: 2.8, max: 8, step: 0.2 },
      {
        key: 'mountStyle',
        type: 'select',
        label: tr ? 'Mıknatıs Yuvası Tipi' : 'Magnet Pocket Style',
        options: [
          { value: 'openPocket', label: tr ? 'Açık Arka Cep (Yapıştırma)' : 'Glue-on Back Pocket' },
          { value: 'embedded', label: tr ? 'İçe Gömülü (Pause Baskı)' : 'Embedded Internal Cavity' },
          { value: 'sheet', label: tr ? 'Düz Taban (Yuvasız / Folyo)' : 'Solid Flat Back (Magnet Sheet)' },
        ],
      },
      {
        key: 'magnetShape',
        type: 'select',
        label: tr ? 'Mıknatıs Şekli' : 'Magnet Shape',
        options: [
          { value: 'circle', label: tr ? 'Yuvarlak Mıknatıs' : 'Round Magnet' },
          { value: 'rect', label: tr ? 'Blok Dikdörtgen Mıknatıs' : 'Rectangular Block Magnet' },
        ],
      },
      {
        key: 'magnetCount',
        type: 'select',
        label: tr ? 'Mıknatıs Adedi' : 'Magnet Count',
        options: [
          { value: '1', label: tr ? '1 Mıknatıs (Orta)' : '1 Magnet (Center)' },
          { value: '2', label: tr ? '2 Mıknatıs (Çiftli)' : '2 Magnets (Pair)' },
        ],
      },
      { key: 'magnetDia', type: 'range', label: tr ? 'Mıknatıs Yuvası Çapı (mm)' : 'Magnet Hole Dia (mm)', min: 4, max: 20, step: 0.2 },
      { key: 'magnetBlockW', type: 'range', label: tr ? 'Blok Mıknatıs Eni (mm)' : 'Block Magnet W (mm)', min: 6, max: 35, step: 0.5 },
      { key: 'magnetBlockH', type: 'range', label: tr ? 'Blok Mıknatıs Boyu (mm)' : 'Block Magnet H (mm)', min: 4, max: 20, step: 0.5 },
      { key: 'magnetDepth', type: 'range', label: tr ? 'Mıknatıs Yuvası Derinliği (mm)' : 'Magnet Hole Depth (mm)', min: 1.0, max: 5, step: 0.2 },
      {
        key: 'artworkMode',
        type: 'select',
        label: tr ? 'Üst Tasarım Modu' : 'Top Artwork',
        options: [
          { value: 'icon', label: tr ? 'Hazır İkon' : 'Built-in Icon' },
          { value: 'text', label: tr ? 'Yazı (Metin)' : 'Text' },
          { value: 'svg', label: tr ? 'Özel SVG Yükle' : 'Custom SVG' },
          { value: 'image', label: tr ? 'Görsel Kabartma (PNG/JPG)' : 'Image Relief (PNG/JPG)' },
        ],
      },
      { key: 'text', type: 'text', label: tr ? 'Yazı' : 'Text' },
      { key: 'fontId', type: 'select', label: tr ? 'Yazı Tipi' : 'Font', options: fontList.map((f) => ({ value: f.id, label: f.name })) },
      {
        key: 'icon',
        type: 'select',
        label: tr ? 'Hazır İkon' : 'Icon',
        options: Object.keys(BUILTIN_ICONS).filter((k) => k !== 'none').map((k) => ({ value: k, label: k.toUpperCase() })),
      },
      { key: 'customSvg', type: 'file', accept: '.svg', label: i18n.t('uploadSvg') },
      { key: 'imageGrid', type: 'file', accept: 'image/png,image/jpeg,image/webp', label: i18n.t('uploadImage') },
      { key: 'artworkSize', type: 'range', label: tr ? 'Desen / Yazı Boyutu (mm)' : 'Artwork Size (mm)', min: 10, max: 60, step: 1 },
      { key: 'reliefHeight', type: 'range', label: tr ? 'Kabartma Yüksekliği (mm)' : 'Relief Height (mm)', min: 0.4, max: 2.5, step: 0.2 },
      { key: 'sliderLength', type: 'range', label: tr ? 'Slider Uzunluğu (mm)' : 'Slider Length (mm)', min: 38, max: 80, step: 1 },
      { key: 'sliderWidth', type: 'range', label: tr ? 'Slider Genişliği (mm)' : 'Slider Width (mm)', min: 22, max: 50, step: 1 },
      { key: 'baseColor', type: 'color', label: i18n.t('colorBase') },
      { key: 'accentColor', type: 'color', label: i18n.t('colorText') },
    ];
  },

  async build(p, ctx) {
    const magR = Number(p.magnetDia) / 2;
    const magD = Number(p.magnetDepth);

    if (p.mode === 'slider') {
      const L = Number(p.sliderLength);
      const W = Number(p.sliderWidth);
      const clr = Number(p.sliderClearance);
      const bodyT = Math.max(3.6, magD + 1.4);
      const halfA_x = -(W / 2 + 6);
      const halfB_x = W / 2 + 6;
      const holeYs = [-L * 0.28, 0, L * 0.28];

      const buildHalf = (cx, isTop) => {
        const geoms = [];
        // Bottom plate with magnet holes at Z=0..magD
        const bot = roundedRectShape(W, L, 6, cx, 0);
        for (const hy of holeYs) bot.holes.push(circleHolePath(Math.min(magR, W * 0.25), cx, hy));
        geoms.push(extrudeShapes(bot, magD, 0, 20));
        // Solid cover plate above magnet pockets
        const top = roundedRectShape(W, L, 6, cx, 0);
        geoms.push(extrudeShapes(top, bodyT - magD, magD, 20));
        // Guide rails on sides (A has outer rails, B has inner tongue)
        if (!isTop) {
          geoms.push(createBox(2.2, L - 6, 1.8, cx - W / 2 + 1.1, 0, bodyT));
          geoms.push(createBox(2.2, L - 6, 1.8, cx + W / 2 - 1.1, 0, bodyT));
        } else {
          const innerW = W - 4.4 - clr * 2;
          geoms.push(createBox(innerW, L - 10, 1.5, cx, 0, bodyT));
        }
        return safeMerge(geoms);
      };

      const parts = [
        { name: 'Slider Bottom', color: p.baseColor, geometry: buildHalf(halfA_x, false) },
        { name: 'Slider Top', color: p.accentColor, geometry: buildHalf(halfB_x, true) },
      ];
      return parts;
    }

    // Fridge magnet mode
    const size = Number(p.size);
    const effW = p.shape === 'rect' ? Number(p.rectWidth || 64) : size;
    const effH = p.shape === 'rect' ? Number(p.rectHeight || 38) : size;
    const T = p.mountStyle === 'embedded' ? Math.max(magD + 1.8, Number(p.thickness)) : Math.max(magD + 1.0, Number(p.thickness));
    const baseGeoms = [];

    if (p.mountStyle === 'sheet') {
      baseGeoms.push(extrudeShapes(makeBaseShape(p, size, 0, 0), T, 0, 24));
    } else {
      const shapeTrim = p.shape === 'heart' ? 0.58 : p.shape === 'star' ? 0.44 : p.shape === 'hex' ? 0.78 : 1.0;
      const availW = effW * shapeTrim;
      const availH = effH * shapeTrim;
      const mCount = p.magnetCount === '2' ? 2 : 1;
      const safeR = mCount === 2
        ? Math.max(1.5, Math.min(magR, availW * 0.17, availH * 0.28))
        : Math.max(1.5, Math.min(magR, availW * 0.34, availH * 0.34));
      const pairOff = Math.max(safeR + 1.2, Math.min(availW * 0.26, availW / 2 - safeR - 1.5));
      const mCenters = mCount === 2 ? [-pairOff, pairOff] : [0];
      const holeY = p.shape === 'heart' ? size * 0.08 : 0;

      const pocketLayer = makeBaseShape(p, size, 0, 0);
      for (const mx of mCenters) {
        if (p.magnetShape === 'rect') {
          const mw = Math.max(3, Math.min(Number(p.magnetBlockW || 20), (availW / mCount) - 3));
          const mh = Math.max(3, Math.min(Number(p.magnetBlockH || 10), availH - 3));
          pocketLayer.holes.push(roundedRectHolePath(mw, mh, 1.0, mx, holeY));
        } else {
          pocketLayer.holes.push(circleHolePath(safeR, mx, holeY));
        }
      }

      if (p.mountStyle === 'embedded') {
        const floorT = 0.8;
        baseGeoms.push(extrudeShapes(makeBaseShape(p, size, 0, 0), floorT, 0, 24));
        baseGeoms.push(extrudeShapes(pocketLayer, magD, floorT, 24));
        baseGeoms.push(extrudeShapes(makeBaseShape(p, size, 0, 0), T - floorT - magD, floorT + magD, 24));
      } else {
        baseGeoms.push(extrudeShapes(pocketLayer, magD, 0, 24));
        baseGeoms.push(extrudeShapes(makeBaseShape(p, size, 0, 0), T - magD, magD, 24));
      }
    }

    const parts = [{ name: 'Magnet Base', color: p.baseColor, geometry: safeMerge(baseGeoms) }];

    const artSize = Math.min(Number(p.artworkSize), Math.min(effW, effH) - 6);
    let artGeo = null;
    if (p.artworkMode === 'text' && p.text && p.text.trim()) {
      const font = await ctx.fontEngine.loadFont(p.fontId);
      const { shapes } = ctx.fontEngine.textToShapes(font, p.text, artSize * 0.65, 0.3);
      if (shapes.length) artGeo = extrudeShapes(shapes, Number(p.reliefHeight), T, 16);
    } else if (p.artworkMode === 'icon' && BUILTIN_ICONS[p.icon]) {
      const { shapes } = svgStringToShapes(BUILTIN_ICONS[p.icon], artSize);
      if (shapes.length) artGeo = extrudeShapes(shapes, Number(p.reliefHeight), T, 16);
    } else if (p.artworkMode === 'svg' && p.customSvg) {
      const { shapes } = svgStringToShapes(p.customSvg, artSize);
      if (shapes.length) artGeo = extrudeShapes(shapes, Number(p.reliefHeight), T, 16);
    } else if (p.artworkMode === 'image' && p.imageGrid) {
      artGeo = buildImageReliefGeometry(p.imageGrid, artSize, Number(p.reliefHeight), T);
    }

    if (artGeo) {
      parts.push({ name: 'Magnet Artwork', color: p.accentColor, geometry: artGeo });
    }

    return parts;
  },
};
