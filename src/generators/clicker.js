import {
  circleHolePath,
  circleShape,
  extrudeShapes,
  heartHolePath,
  heartShape,
  polygonShape,
  roundedRectHolePath,
  roundedRectShape,
  safeMerge,
  starHolePath,
  starShape,
} from '../core/geometryUtils.js';
import { BUILTIN_ICONS, svgStringToShapes } from '../core/svgEngine.js';
import { buildKeycapShellGeometry, buildMxStemGeometry } from './keycap.js';

function getSwitchPositions(layout, pitch = 19.5) {
  if (layout === '2') return [[-pitch / 2, 0], [pitch / 2, 0]];
  if (layout === '3') return [[-pitch, 0], [0, 0], [pitch, 0]];
  if (layout === '2x2') {
    const h = pitch / 2;
    return [[-h, h], [h, h], [-h, -h], [h, -h]];
  }
  if (layout === 'wasd') {
    return [[0, pitch * 0.55], [-pitch, -pitch * 0.45], [0, -pitch * 0.45], [pitch, -pitch * 0.45]];
  }
  return [[0, 0]];
}

function makeHousingOuter(shapeType, width, depth, layout) {
  if (layout === '1' && shapeType === 'circle') return circleShape(Math.max(28, depth) / 2, 0, 0);
  if (layout === '1' && shapeType === 'hex') return polygonShape(6, Math.max(28, depth) / 2, 0, 0, 30);
  if (layout === '1' && shapeType === 'heart') return heartShape(Math.max(40, depth * 1.4), 0, 0);
  if (layout === '1' && shapeType === 'star') return starShape(Math.max(26, depth * 0.85), Math.max(15.5, depth * 0.52), 5, 0, 0);
  return roundedRectShape(width, depth, 5, 0, 0);
}

function makeHousingShape(shapeType, width, depth, layout) {
  const s = makeHousingOuter(shapeType, width, depth, layout);
  const cutYOffset = layout === '1' && shapeType === 'heart' ? -0.6 : layout === '1' && shapeType === 'star' ? -1.0 : 0;
  for (const [sx, sy] of getSwitchPositions(layout)) {
    s.holes.push(roundedRectHolePath(14.0, 14.0, 0.4, sx, sy + cutYOffset));
  }
  return s;
}

export const clickerGenerator = {
  id: 'clicker',
  defaults: {
    switchCount: '1',
    shape: 'roundedSquare',
    baseSize: 28,
    baseHeight: 14.5,
    plateThickness: 1.5,
    closedBottom: true,
    addLoop: true,
    holeDia: 4.0,
    includeKeycap: true,
    legendMode: 'text',
    keycapText: 'CLICK',
    icon: 'bolt',
    customSvg: '',
    fontId: 'Poppins-Bold.ttf',
    legendSize: 4.2,
    baseColor: '#1e293b',
    capColor: '#3b82f6',
    legendColor: '#f8fafc',
  },

  schema(i18n, fontList) {
    const tr = i18n.lang === 'tr';
    return [
      {
        key: 'switchCount',
        type: 'select',
        label: tr ? 'Switch Dizilimi' : 'Switch Layout',
        options: [
          { value: '1', label: tr ? '1\'li (Tekli)' : '1x Single' },
          { value: '2', label: tr ? '2\'li (İkili Fidget)' : '2x Row Fidget' },
          { value: '3', label: tr ? '3\'lü (Üçlü Fidget)' : '3x Row Fidget' },
          { value: '2x2', label: tr ? '2×2 Kare Grid (4\'lü)' : '2x2 Quad Grid' },
          { value: 'wasd', label: tr ? 'WASD Oyun Seti (4\'lü)' : 'WASD Cluster (4x)' },
        ],
      },
      {
        key: 'shape',
        type: 'select',
        label: tr ? 'Gövde Şekli' : 'Housing Shape',
        options: [
          { value: 'roundedSquare', label: tr ? 'Yuvarlatılmış Kare' : 'Rounded Square' },
          { value: 'circle', label: tr ? 'Yuvarlak' : 'Circle' },
          { value: 'hex', label: tr ? 'Altıgen' : 'Hexagon' },
          { value: 'heart', label: tr ? 'Kalp' : 'Heart' },
          { value: 'star', label: tr ? 'Yıldız' : 'Star' },
        ],
      },
      { key: 'baseSize', type: 'range', label: tr ? 'Gövde Boyutu (mm)' : 'Body Size (mm)', min: 21, max: 46, step: 0.5 },
      { key: 'baseHeight', type: 'range', label: tr ? 'Gövde Yüksekliği (mm)' : 'Housing Height (mm)', min: 11, max: 20, step: 0.5 },
      { key: 'plateThickness', type: 'range', label: tr ? 'Üst Switch Plaka Kalınlığı (mm)' : 'Top Switch Plate (mm)', min: 1.2, max: 2.0, step: 0.1 },
      { key: 'closedBottom', type: 'checkbox', label: tr ? 'Alt Taban Kapalı (Pin Koruması)' : 'Closed Bottom Floor (Pin Guard)' },
      { key: 'addLoop', type: 'checkbox', label: tr ? 'Anahtarlık Deliği Kulağı Ekle' : 'Add Keychain Lug' },
      { key: 'holeDia', type: 'range', label: tr ? 'Delik Çapı (mm)' : 'Hole Diameter (mm)', min: 2.5, max: 6, step: 0.2 },
      { key: 'includeKeycap', type: 'checkbox', label: tr ? 'Uyumlu 1U Keycap Dahil Et' : 'Include Matching 1U Keycap' },
      {
        key: 'legendMode',
        type: 'select',
        label: tr ? 'Keycap Üstü' : 'Keycap Legend',
        options: [
          { value: 'text', label: tr ? 'Yazı' : 'Text' },
          { value: 'icon', label: tr ? 'Hazır İkon' : 'Built-in Icon' },
          { value: 'svg', label: tr ? 'Özel SVG' : 'Custom SVG' },
        ],
      },
      { key: 'keycapText', type: 'text', label: tr ? 'Keycap Yazısı' : 'Keycap Text' },
      { key: 'fontId', type: 'select', label: tr ? 'Yazı Tipi' : 'Font', options: fontList.map((f) => ({ value: f.id, label: f.name })) },
      {
        key: 'icon',
        type: 'select',
        label: tr ? 'Hazır İkon' : 'Built-in Icon',
        options: Object.keys(BUILTIN_ICONS).filter((k) => k !== 'none').map((k) => ({ value: k, label: k.toUpperCase() })),
      },
      { key: 'customSvg', type: 'file', accept: '.svg', label: i18n.t('uploadSvg') },
      { key: 'legendSize', type: 'range', label: tr ? 'Yazı / İkon Boyutu (mm)' : 'Legend Size (mm)', min: 2.5, max: 9, step: 0.2 },
      { key: 'baseColor', type: 'color', label: tr ? 'Gövde Rengi' : 'Housing Color' },
      { key: 'capColor', type: 'color', label: tr ? 'Keycap Rengi' : 'Keycap Color' },
      { key: 'legendColor', type: 'color', label: i18n.t('colorText') },
    ];
  },

  async build(p, ctx) {
    const layout = String(p.switchCount || '1');
    const positions = getSwitchPositions(layout);
    const size = Number(p.baseSize);
    const pitch = 19.5;
    const colsSpan = layout === '3' || layout === 'wasd' ? 3 : layout === '2' || layout === '2x2' ? 2 : 1;
    const rowsSpan = layout === '2x2' || layout === 'wasd' ? 2 : 1;
    const totalW = size + (colsSpan - 1) * pitch;
    const totalD = size + (rowsSpan - 1) * pitch;
    const H = Number(p.baseHeight);
    const plateT = Number(p.plateThickness);
    const effHexW = layout === '1' && (p.shape === 'hex' || p.shape === 'circle') ? Math.max(28, size) : totalW;
    const effOuterW = layout === '1' && p.shape === 'heart'
      ? Math.max(40, size * 1.4) * (32 / 34)
      : layout === '1' && p.shape === 'star'
        ? Math.max(26, size * 0.85) * 1.9
        : effHexW;
    const bodyCx = p.includeKeycap ? -(effOuterW / 2 + 8) : 0;

    const housingGeoms = [];
    const bottomT = p.closedBottom === false ? 0 : 1.6;

    const makeOuterBaseShape = () => makeHousingOuter(p.shape, totalW, totalD, layout);

    // Solid bottom floor (Z=0..1.6mm) so clicker isn't hollow through to the table/keyring
    if (bottomT > 0) {
      const floorGeo = extrudeShapes(makeOuterBaseShape(), bottomT, 0, 20);
      floorGeo.translate(bodyCx, 0, 0);
      housingGeoms.push(floorGeo);
    }

    // Hollow middle chamber (Z=bottomT..H-plateT) with wall-safe inner cavity shape
    const skirtShape = makeOuterBaseShape();
    if (layout === '1' && p.shape === 'heart') {
      skirtShape.holes.push(heartHolePath(Math.max(26, Math.max(40, size * 1.4) - 6.0), 0, 0));
    } else if (layout === '1' && p.shape === 'circle') {
      skirtShape.holes.push(circleHolePath(Math.max(8, Math.max(28, size) / 2 - 2.4), 0, 0));
    } else if (layout === '1' && p.shape === 'hex') {
      const maxSq = Math.max(14.6, (Math.max(28, size) / 2) * 0.866 * 2 - 4.4);
      const cav = Math.min(maxSq, Math.max(14.6, size - 4.4));
      skirtShape.holes.push(circleHolePath(cav / 2, 0, 0));
    } else if (layout === '1' && p.shape === 'star') {
      const sr = Math.max(26, size * 0.85);
      skirtShape.holes.push(starHolePath(Math.max(18, sr - 4.5), Math.max(11, sr * 0.6 - 3.5), 5, 0, 0));
    } else {
      skirtShape.holes.push(roundedRectHolePath(Math.max(15.2 + (colsSpan - 1) * pitch, totalW - 4.4), Math.max(15.2 + (rowsSpan - 1) * pitch, totalD - 4.4), 2.5, 0, 0));
    }
    const skirtGeo = extrudeShapes(skirtShape, Math.max(3, H - plateT - bottomT), bottomT, 20);
    skirtGeo.translate(bodyCx, 0, 0);
    housingGeoms.push(skirtGeo);

    // Top mounting plate (1.5 mm thick with 14x14mm MX cutouts)
    const topPlateShape = makeHousingShape(p.shape, totalW, totalD, layout);
    const topPlateGeo = extrudeShapes(topPlateShape, plateT, H - plateT, 20);
    topPlateGeo.translate(bodyCx, 0, 0);
    housingGeoms.push(topPlateGeo);

    if (p.addLoop) {
      const holeR = Number(p.holeDia) / 2;
      const lugR = holeR + 2.4;
      const lugX = bodyCx - effOuterW / 2 - lugR * 0.45;
      const lug = circleShape(lugR, lugX, 0);
      lug.holes.push(circleHolePath(holeR, lugX, 0));
      housingGeoms.push(extrudeShapes(lug, 3.2, 0, 20));
    }

    const parts = [{ name: 'Switch Housing', color: p.baseColor, geometry: safeMerge(housingGeoms) }];

    if (p.includeKeycap) {
      const capBaseX = Math.max(totalW / 2, effOuterW / 2) + 8 + 18.1 / 2 + (colsSpan - 1) * (pitch / 2);
      const capGeoms = [];
      const legendGeoms = [];

      let legendShapes = [];
      const { topW, topD, topZ } = buildKeycapShellGeometry(18.1, 18.1, 9.0, 1.5, 1.6);
      const maxCapLegend = Math.min(Number(p.legendSize), topW - 2.2, topD - 2.2);
      if (p.legendMode === 'text' && p.keycapText && p.keycapText.trim()) {
        const font = await ctx.fontEngine.loadFont(p.fontId);
        legendShapes = ctx.fontEngine.fitTextShapes(font, p.keycapText, maxCapLegend, topW - 2.2, topD - 2.2, 0.15).shapes;
      } else if (p.legendMode === 'icon' && BUILTIN_ICONS[p.icon]) {
        legendShapes = svgStringToShapes(BUILTIN_ICONS[p.icon], maxCapLegend).shapes;
      } else if (p.legendMode === 'svg' && p.customSvg) {
        legendShapes = svgStringToShapes(p.customSvg, maxCapLegend).shapes;
      }

      for (const [sx, sy] of positions) {
        const cx = capBaseX + sx;
        const { geoms } = buildKeycapShellGeometry(18.1, 18.1, 9.0, 1.5, 1.6);
        geoms.push(buildMxStemGeometry(9.0 - 1.5, 5.5));
        const oneCap = safeMerge(geoms);
        oneCap.translate(cx, sy, 0);
        capGeoms.push(oneCap);

        if (legendShapes.length) {
          const lGeo = extrudeShapes(legendShapes, 0.6, topZ, 14);
          lGeo.translate(cx, sy, 0);
          legendGeoms.push(lGeo);
        }
      }

      parts.push({ name: 'Clicker Keycap', color: p.capColor, geometry: safeMerge(capGeoms) });
      if (legendGeoms.length) {
        parts.push({ name: 'Keycap Legend', color: p.legendColor, geometry: safeMerge(legendGeoms) });
      }
    }

    return parts;
  },
};
