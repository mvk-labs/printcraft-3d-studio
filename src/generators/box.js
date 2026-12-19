import {
  circleHolePath,
  createBox,
  extrudeShapes,
  roundedRectHolePath,
  roundedRectShape,
  safeMerge,
} from '../core/geometryUtils.js';
import { translateShapes } from '../core/fontEngine.js';
import { BUILTIN_ICONS, svgStringToShapes } from '../core/svgEngine.js';

export const boxGenerator = {
  id: 'box',
  defaults: {
    width: 90,
    depth: 60,
    height: 30,
    wall: 2.4,
    bottom: 2.0,
    cornerRadius: 5,
    clearance: 0.25,
    lidStyle: 'snap',
    magnetDia: 6.2,
    magnetDepth: 2.2,
    cols: 2,
    rows: 2,
    dividerHeight: 24,
    lidText: 'PRINTCRAFT',
    lidIcon: 'none',
    fontId: 'Poppins-Bold.ttf',
    lidTextSize: 9,
    lidPattern: 'ribs',
    baseColor: '#1e293b',
    lidColor: '#3b82f6',
    accentColor: '#f8fafc',
  },

  schema(i18n, fontList) {
    const tr = i18n.lang === 'tr';
    return [
      {
        key: 'lidStyle',
        type: 'select',
        label: tr ? 'Kutu & Kapak Tipi' : 'Box & Lid Style',
        options: [
          { value: 'snap', label: tr ? 'Üstten Geçmeli Kapak' : 'Snap-Fit Lift Lid' },
          { value: 'slide', label: tr ? 'Kızaklı Sürgülü Kapak' : 'Sliding Lid' },
          { value: 'magnetic', label: tr ? 'Mıknatıslı Kapak (4 Köşe Yuva)' : 'Magnetic Lid (4 Corner Magnets)' },
          { value: 'open', label: tr ? 'Açık Tepsi (Kapaksız)' : 'Open Organizer Tray' },
        ],
      },
      { key: 'magnetDia', type: 'range', label: tr ? 'Kapak Mıknatıs Çapı (mm)' : 'Corner Magnet Dia (mm)', min: 3, max: 10, step: 0.2 },
      { key: 'magnetDepth', type: 'range', label: tr ? 'Kapak Mıknatıs Derinliği (mm)' : 'Corner Magnet Depth (mm)', min: 1.0, max: 4, step: 0.2 },
      { key: 'width', type: 'range', label: tr ? 'Genişlik X (mm)' : 'Width X (mm)', min: 35, max: 200, step: 1 },
      { key: 'depth', type: 'range', label: tr ? 'Derinlik Y (mm)' : 'Depth Y (mm)', min: 30, max: 180, step: 1 },
      { key: 'height', type: 'range', label: tr ? 'Yükseklik Z (mm)' : 'Height Z (mm)', min: 14, max: 110, step: 1 },
      { key: 'wall', type: 'range', label: tr ? 'Duvar Kalınlığı (mm)' : 'Wall Thickness (mm)', min: 1.4, max: 5, step: 0.2 },
      { key: 'bottom', type: 'range', label: tr ? 'Taban Kalınlığı (mm)' : 'Bottom Thickness (mm)', min: 1.2, max: 5, step: 0.2 },
      { key: 'cornerRadius', type: 'range', label: tr ? 'Köşe Yuvarlama (mm)' : 'Corner Radius (mm)', min: 0, max: 15, step: 0.5 },
      { key: 'clearance', type: 'range', label: tr ? 'Geçme Payı / Tolerans (mm)' : 'Fit Clearance (mm)', min: 0.1, max: 0.6, step: 0.05 },
      { key: 'cols', type: 'range', label: tr ? 'Yatay Bölme Sayısı' : 'Grid Columns', min: 1, max: 6, step: 1 },
      { key: 'rows', type: 'range', label: tr ? 'Dikey Bölme Sayısı' : 'Grid Rows', min: 1, max: 6, step: 1 },
      { key: 'dividerHeight', type: 'range', label: tr ? 'Bölme Yüksekliği (mm)' : 'Divider Height (mm)', min: 8, max: 95, step: 1 },
      { key: 'lidText', type: 'text', label: tr ? 'Kapak Yazısı' : 'Lid Text' },
      {
        key: 'lidIcon',
        type: 'select',
        label: tr ? 'Kapak İkonu' : 'Lid Icon',
        options: Object.keys(BUILTIN_ICONS).map((k) => ({ value: k, label: k === 'none' ? (tr ? 'Yok' : 'None') : k.toUpperCase() })),
      },
      { key: 'fontId', type: 'select', label: tr ? 'Yazı Tipi' : 'Font', options: fontList.map((f) => ({ value: f.id, label: f.name })) },
      { key: 'lidTextSize', type: 'range', label: tr ? 'Yazı Boyutu (mm)' : 'Text Size (mm)', min: 5, max: 22, step: 0.5 },
      {
        key: 'lidPattern',
        type: 'select',
        label: tr ? 'Kapak Deseni' : 'Lid Accent',
        options: [
          { value: 'ribs', label: tr ? 'Kenar Çerçeve' : 'Border Rim' },
          { value: 'none', label: tr ? 'Düz' : 'Plain' },
        ],
      },
      { key: 'baseColor', type: 'color', label: i18n.t('colorBase') },
      { key: 'lidColor', type: 'color', label: i18n.t('colorLid') },
      { key: 'accentColor', type: 'color', label: i18n.t('colorAccent') },
    ];
  },

  async build(p, ctx) {
    const W = Number(p.width);
    const D = Number(p.depth);
    const H = Number(p.height);
    const wall = Number(p.wall);
    const bottom = Number(p.bottom);
    const r = Math.min(Number(p.cornerRadius), W / 2 - 1, D / 2 - 1);
    const clr = Number(p.clearance);
    const cols = Math.max(1, Math.round(Number(p.cols)));
    const rows = Math.max(1, Math.round(Number(p.rows)));
    const divH = Math.min(Number(p.dividerHeight), H - bottom - (p.lidStyle === 'slide' ? 3.5 : 0.5));

    const boxCx = p.lidStyle === 'open' ? 0 : -(W / 2 + 8);
    const lidCx = W / 2 + 8;

    const baseGeoms = [];

    // 1. Box Bottom Plate
    const outerShape = roundedRectShape(W, D, r, boxCx, 0);
    baseGeoms.push(extrudeShapes(outerShape, bottom, 0, 20));

    // 2. Box Outer Walls
    const innerW = Math.max(8, W - wall * 2);
    const innerD = Math.max(8, D - wall * 2);
    const innerR = Math.max(0.4, r - wall);
    const wallShape = roundedRectShape(W, D, r, boxCx, 0);
    wallShape.holes.push(roundedRectHolePath(innerW, innerD, innerR, boxCx, 0));

    if (p.lidStyle === 'slide') {
      // Lower 3 walls + front entry cut + upper slide rails
      const railZ = H - 3.0;
      baseGeoms.push(extrudeShapes(wallShape, Math.max(2, railZ - bottom), bottom, 20));
      // Left, Right, Back top walls above slide slot
      baseGeoms.push(createBox(wall, D, 3.0, boxCx - W / 2 + wall / 2, 0, railZ));
      baseGeoms.push(createBox(wall, D, 3.0, boxCx + W / 2 - wall / 2, 0, railZ));
      baseGeoms.push(createBox(W, wall, 3.0, boxCx, D / 2 - wall / 2, railZ));
      // Inner slide groove lips on left and right
      baseGeoms.push(createBox(1.4, D - wall, 1.2, boxCx - innerW / 2 + 0.7, -wall / 2, H - 1.2));
      baseGeoms.push(createBox(1.4, D - wall, 1.2, boxCx + innerW / 2 - 0.7, -wall / 2, H - 1.2));
    } else {
      baseGeoms.push(extrudeShapes(wallShape, Math.max(2, H - bottom), bottom, 20));
      // Inner lip step for snap-fit lid
      if (p.lidStyle === 'snap') {
        const lipOuter = roundedRectShape(innerW + 1.2, innerD + 1.2, Math.max(0, innerR + 0.6), boxCx, 0);
        lipOuter.holes.push(roundedRectHolePath(innerW - 1.0, innerD - 1.0, Math.max(0, innerR - 0.5), boxCx, 0));
        baseGeoms.push(extrudeShapes(lipOuter, 4.0, H - 0.2, 20));
      } else if (p.lidStyle === 'magnetic') {
        // 4 corner magnet bosses inside top corners of box (clamped so bosses never overlap)
        const bossSize = Math.min(Number(p.magnetDia) + 3.2, innerW * 0.42, innerD * 0.42);
        const mR = Math.max(1.2, Math.min(Number(p.magnetDia) / 2, bossSize / 2 - 1.2));
        const mD = Math.min(Number(p.magnetDepth), H - bottom - 2);
        const offX = innerW / 2 - bossSize / 2 + 0.4;
        const offY = innerD / 2 - bossSize / 2 + 0.4;
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            const bx = boxCx + sx * offX;
            const by = sy * offY;
            const bossSolid = roundedRectShape(bossSize, bossSize, 2, bx, by);
            baseGeoms.push(extrudeShapes(bossSolid, H - bottom - mD, bottom, 12));
            const bossTop = roundedRectShape(bossSize, bossSize, 2, bx, by);
            bossTop.holes.push(circleHolePath(mR, bx, by));
            baseGeoms.push(extrudeShapes(bossTop, mD, H - mD, 16));
          }
        }
      }
    }

    // 3. Internal Dividers
    const divThick = Math.max(1.2, wall * 0.75);
    if (divH > 1) {
      for (let c = 1; c < cols; c++) {
        const dx = boxCx - innerW / 2 + (innerW * c) / cols;
        baseGeoms.push(createBox(divThick, innerD + 0.4, divH, dx, 0, bottom));
      }
      for (let rw = 1; rw < rows; rw++) {
        const dy = -innerD / 2 + (innerD * rw) / rows;
        baseGeoms.push(createBox(innerW + 0.4, divThick, divH, boxCx, dy, bottom));
      }
    }

    const parts = [{ name: 'Box Body', color: p.baseColor, geometry: safeMerge(baseGeoms) }];

    // 4. Lid (for snap or slide)
    if (p.lidStyle !== 'open') {
      const lidGeoms = [];
      let lidTopZ = 2.0;

      if (p.lidStyle === 'snap') {
        const lidW = W + wall * 2 + clr * 2;
        const lidD = D + wall * 2 + clr * 2;
        const lidR = r + wall;
        const lidTopPlate = roundedRectShape(lidW, lidD, lidR, lidCx, 0);
        lidGeoms.push(extrudeShapes(lidTopPlate, 2.0, 0, 20));
        const skirt = roundedRectShape(lidW, lidD, lidR, lidCx, 0);
        skirt.holes.push(roundedRectHolePath(W + clr * 2, D + clr * 2, r, lidCx, 0));
        lidGeoms.push(extrudeShapes(skirt, 5.5, 2.0, 20));
        lidTopZ = 2.0;
        // Put lid flat on bed upside down? No, printing lid top-down at Z=0 -> skirt goes up!
        // Keep text/decoration on inside? Better: print lid upright? Wait: if skirt goes DOWN, top plate floats!
        // Here top plate IS at Z=0..2.0 and skirt goes UP from Z=2.0..7.5 -> 100% flat on bed with ZERO overhangs!
      } else if (p.lidStyle === 'slide') {
        const slideW = innerW - clr * 2;
        const slideD = D - wall * 0.5;
        const slideShape = roundedRectShape(slideW, slideD, Math.max(1, innerR), lidCx, 0);
        lidGeoms.push(extrudeShapes(slideShape, 1.8, 0, 16));
        // Finger pull tab at front
        lidGeoms.push(createBox(Math.min(26, slideW * 0.45), 3.0, 1.2, lidCx, -slideD / 2 + 4.5, 1.8));
        lidTopZ = 1.8;
      } else if (p.lidStyle === 'magnetic') {
        const bossSize = Math.min(Number(p.magnetDia) + 3.2, innerW * 0.42, innerD * 0.42);
        const mR = Math.max(1.2, Math.min(Number(p.magnetDia) / 2, bossSize / 2 - 1.2));
        const mD = Number(p.magnetDepth);
        const lidH = Math.max(3.2, mD + 1.2);
        const offX = innerW / 2 - bossSize / 2 + 0.4;
        const offY = innerD / 2 - bossSize / 2 + 0.4;
        // Magnet pockets face DOWN (Z=0..mD) so text/icon stay facing UP when closed on box!
        const botMagLayer = roundedRectShape(W, D, r, lidCx, 0);
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            botMagLayer.holes.push(circleHolePath(mR, lidCx + sx * offX, sy * offY));
          }
        }
        lidGeoms.push(extrudeShapes(botMagLayer, mD, 0, 20));
        lidGeoms.push(extrudeShapes(roundedRectShape(W, D, r, lidCx, 0), lidH - mD, mD, 20));
        lidTopZ = lidH;
      }

      parts.push({ name: 'Lid', color: p.lidColor, geometry: safeMerge(lidGeoms) });

      // Lid decoration / text & optional icon
      const accentGeoms = [];
      if (p.lidStyle === 'slide') {
        if (p.lidPattern === 'ribs') {
          const fw = innerW - clr * 2 - 2.4;
          const fd = D - wall * 0.5 - 2.4;
          const rim = roundedRectShape(fw, fd, Math.max(0.5, innerR - 1), lidCx, 0);
          rim.holes.push(roundedRectHolePath(Math.max(4, fw - 3), Math.max(4, fd - 3), Math.max(0.5, innerR - 2.5), lidCx, 0));
          accentGeoms.push(extrudeShapes(rim, 0.8, lidTopZ, 16));
        }
      }
      if ((p.lidStyle === 'slide' || p.lidStyle === 'snap' || p.lidStyle === 'magnetic')) {
        const yTextShift = p.lidIcon && p.lidIcon !== 'none' ? -5 : (p.lidStyle === 'slide' ? 2 : 0);
        if (p.lidText && p.lidText.trim()) {
          const font = await ctx.fontEngine.loadFont(p.fontId);
          const maxW = p.lidStyle === 'slide' ? Math.max(12, innerW - clr * 2 - 8) : Math.max(12, W - 8);
          const maxH = p.lidStyle === 'slide' ? Math.max(8, D - wall * 0.5 - 14) : Math.max(8, D - 8);
          const { shapes } = ctx.fontEngine.fitTextShapes(font, p.lidText, Number(p.lidTextSize), maxW, maxH, 0.3);
          if (shapes.length) {
            const g = extrudeShapes(shapes, 0.7, lidTopZ, 16);
            g.translate(lidCx, yTextShift, 0);
            accentGeoms.push(g);
          }
        }
        if (p.lidIcon && p.lidIcon !== 'none' && BUILTIN_ICONS[p.lidIcon]) {
          const iconSz = Math.min(12, D * 0.25);
          const { shapes } = svgStringToShapes(BUILTIN_ICONS[p.lidIcon], iconSz);
          if (shapes.length) {
            translateShapes(shapes, lidCx, p.lidText && p.lidText.trim() ? 6 : 0);
            accentGeoms.push(extrudeShapes(shapes, 0.7, lidTopZ, 14));
          }
        }
      }

      if (accentGeoms.length) {
        parts.push({ name: 'Lid Accent', color: p.accentColor, geometry: safeMerge(accentGeoms) });
      }
    }

    return parts;
  },
};
