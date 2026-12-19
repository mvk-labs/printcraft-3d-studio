import * as THREE from 'three';
import {
  circleHolePath,
  circleShape,
  extrudeShapes,
  roundedRectShape,
  safeMerge,
} from '../core/geometryUtils.js';
import { measureShapesBounds, shapesToHaloShapes, translateShapes } from '../core/fontEngine.js';
import { BUILTIN_ICONS, svgStringToShapes } from '../core/svgEngine.js';

export const keychainGenerator = {
  id: 'keychain',
  defaults: {
    text: 'PRINTCRAFT',
    fontId: 'Poppins-Bold.ttf',
    fontSize: 13,
    letterSpacing: 0.4,
    icon: 'none',
    iconPos: 'left',
    shapeStyle: 'pill',
    paddingX: 7,
    paddingY: 5,
    layers: '3',
    baseThickness: 2.6,
    midThickness: 1.0,
    textHeight: 1.2,
    textMode: 'raised',
    loopPos: 'left',
    holeDiameter: 4.2,
    loopMargin: 3.0,
    baseColor: '#1e293b',
    midColor: '#38bdf8',
    textColor: '#f8fafc',
  },

  schema(i18n, fontList) {
    const tr = i18n.lang === 'tr';
    return [
      { key: 'text', type: 'textarea', label: tr ? 'Anahtarlık Yazısı' : 'Keychain Text', rows: 2 },
      { key: 'fontId', type: 'select', label: tr ? 'Yazı Tipi' : 'Font', options: fontList.map((f) => ({ value: f.id, label: f.name })) },
      { key: 'fontSize', type: 'range', label: tr ? 'Yazı Boyutu (mm)' : 'Font Size (mm)', min: 7, max: 32, step: 0.5 },
      { key: 'letterSpacing', type: 'range', label: tr ? 'Harf Aralığı (mm)' : 'Letter Spacing (mm)', min: -1, max: 6, step: 0.2 },
      {
        key: 'icon',
        type: 'select',
        label: tr ? 'Yan İkon (Opsiyonel)' : 'Side Icon',
        options: Object.keys(BUILTIN_ICONS).map((k) => ({ value: k, label: k === 'none' ? (tr ? 'Yok' : 'None') : k.toUpperCase() })),
      },
      {
        key: 'iconPos',
        type: 'select',
        label: tr ? 'İkon Konumu' : 'Icon Position',
        options: [
          { value: 'left', label: tr ? 'Sol' : 'Left' },
          { value: 'right', label: tr ? 'Sağ' : 'Right' },
          { value: 'both', label: tr ? 'İki Yan' : 'Both Sides' },
        ],
      },
      {
        key: 'shapeStyle',
        type: 'select',
        label: tr ? 'Taban Şekli' : 'Base Shape',
        options: [
          { value: 'pill', label: tr ? 'Kapsül (Tam Yuvarlak Köşe)' : 'Capsule / Pill' },
          { value: 'rect', label: tr ? 'Yuvarlatılmış Dikdörtgen' : 'Rounded Rectangle' },
          { value: 'contour', label: tr ? 'Organik Kontur (Halo)' : 'Organic Contour (Halo)' },
        ],
      },
      { key: 'paddingX', type: 'range', label: tr ? 'Yatay Pay (mm)' : 'Horizontal Padding (mm)', min: 2, max: 18, step: 0.5 },
      { key: 'paddingY', type: 'range', label: tr ? 'Dikey Pay (mm)' : 'Vertical Padding (mm)', min: 2, max: 14, step: 0.5 },
      {
        key: 'layers',
        type: 'select',
        label: tr ? 'Katman Sayısı' : 'Color Layers',
        options: [
          { value: '3', label: tr ? '3 Katman (Taban + Çerçeve + Yazı)' : '3 Layers (Base + Rim + Text)' },
          { value: '2', label: tr ? '2 Katman (Taban + Yazı)' : '2 Layers (Base + Text)' },
          { value: '1', label: tr ? '1 Renk (Tek Parça)' : '1 Color (Single)' },
        ],
      },
      {
        key: 'textMode',
        type: 'select',
        label: tr ? 'Yazı Stili' : 'Text Style',
        options: [
          { value: 'raised', label: tr ? 'Kabartma (Üstte)' : 'Raised' },
          { value: 'engraved', label: tr ? 'Gömme Çerçeveli' : 'Framed Inset' },
        ],
      },
      { key: 'baseThickness', type: 'range', label: tr ? 'Taban Kalınlığı (mm)' : 'Base Thickness (mm)', min: 1.4, max: 6, step: 0.2 },
      { key: 'midThickness', type: 'range', label: tr ? 'Ara Katman Kalınlığı (mm)' : 'Middle Layer (mm)', min: 0.4, max: 2.5, step: 0.2 },
      { key: 'textHeight', type: 'range', label: tr ? 'Yazı Yüksekliği (mm)' : 'Text Height (mm)', min: 0.4, max: 3.0, step: 0.2 },
      {
        key: 'loopPos',
        type: 'select',
        label: tr ? 'Anahtarlık Deliği' : 'Keyring Hole',
        options: [
          { value: 'left', label: tr ? 'Sol' : 'Left' },
          { value: 'right', label: tr ? 'Sağ' : 'Right' },
          { value: 'top', label: tr ? 'Üst' : 'Top' },
          { value: 'none', label: tr ? 'Yok' : 'None' },
        ],
      },
      { key: 'holeDiameter', type: 'range', label: tr ? 'Delik Çapı (mm)' : 'Hole Diameter (mm)', min: 2.5, max: 8, step: 0.2 },
      { key: 'baseColor', type: 'color', label: i18n.t('colorBase') },
      { key: 'midColor', type: 'color', label: i18n.t('colorBorder') },
      { key: 'textColor', type: 'color', label: i18n.t('colorText') },
    ];
  },

  async build(p, ctx) {
    const font = await ctx.fontEngine.loadFont(p.fontId);
    const { shapes: rawTextShapes } = ctx.fontEngine.textToShapes(
      font,
      p.text || 'KEYCHAIN',
      Number(p.fontSize),
      Number(p.letterSpacing)
    );

    // Build combined foreground shapes (text + optional side icons)
    const contentShapes = [...rawTextShapes];
    const tb = measureShapesBounds(rawTextShapes) || { minX: -15, maxX: 15, minY: -5, maxY: 5 };
    const iconSvg = p.icon && p.icon !== 'none' ? BUILTIN_ICONS[p.icon] : '';
    if (iconSvg) {
      const iconH = Math.max(7, Number(p.fontSize) * 0.85);
      const gap = 2.5;
      if (p.iconPos === 'left' || p.iconPos === 'both') {
        const { shapes: is } = svgStringToShapes(iconSvg, iconH);
        translateShapes(is, tb.minX - gap - iconH / 2, (tb.minY + tb.maxY) / 2);
        contentShapes.push(...is);
      }
      if (p.iconPos === 'right' || p.iconPos === 'both') {
        const { shapes: is } = svgStringToShapes(iconSvg, iconH);
        translateShapes(is, tb.maxX + gap + iconH / 2, (tb.minY + tb.maxY) / 2);
        contentShapes.push(...is);
      }
    }

    const cb = measureShapesBounds(contentShapes) || { minX: -15, maxX: 15, minY: -5, maxY: 5 };
    // Re-center combined content around (0, 0)
    const cDx = -(cb.minX + cb.maxX) / 2;
    const cDy = -(cb.minY + cb.maxY) / 2;
    translateShapes(contentShapes, cDx, cDy);
    const tw = cb.maxX - cb.minX;
    const th = cb.maxY - cb.minY;

    const holeR = Number(p.holeDiameter) / 2;
    const lugMargin = Number(p.loopMargin);
    const baseDepth = Number(p.baseThickness);
    const midDepth = p.layers === '3' ? Number(p.midThickness) : 0;
    const txtDepth = Number(p.textHeight);
    const parts = [];
    const baseGeoms = [];

    if (p.shapeStyle === 'contour' && contentShapes.length) {
      let holeX = 0;
      let holeY = 0;
      const earR = holeR + lugMargin;
      if (p.loopPos === 'left') holeX = -tw / 2 - earR * 0.9;
      else if (p.loopPos === 'right') holeX = tw / 2 + earR * 0.9;
      else if (p.loopPos === 'top') holeY = th / 2 + earR * 0.9;

      const extraDisk = p.loopPos !== 'none' ? { x: holeX, y: holeY, r: earR } : null;
      const haloPad = Math.max(2.4, Number(p.paddingY));
      const baseHalos = shapesToHaloShapes(contentShapes, haloPad, extraDisk);
      if (baseHalos.length) {
        if (p.loopPos !== 'none') {
          baseHalos[0].holes.push(circleHolePath(holeR, holeX, holeY));
        }
        baseGeoms.push(extrudeShapes(baseHalos, baseDepth, 0, 20));

        if (p.layers === '3' && midDepth > 0.05) {
          const midDisk = p.loopPos !== 'none' ? { x: holeX, y: holeY, r: Math.max(holeR + 1.2, earR - 1.2) } : null;
          const midHalos = shapesToHaloShapes(contentShapes, Math.max(1.2, haloPad - 1.2), midDisk);
          if (midHalos.length) {
            if (p.loopPos !== 'none') midHalos[0].holes.push(circleHolePath(holeR, holeX, holeY));
            const midGeo = extrudeShapes(midHalos, midDepth, baseDepth, 20);
            if (p.layers === '1') baseGeoms.push(midGeo);
            else parts.push({ name: 'Accent Layer', color: p.midColor, geometry: midGeo });
          }
        }

        const textZ = baseDepth + midDepth;
        const txtGeo = extrudeShapes(contentShapes, txtDepth, textZ, 18);
        if (p.layers === '1') baseGeoms.push(txtGeo);
        else parts.push({ name: 'Text', color: p.textColor, geometry: txtGeo });

        parts.unshift({ name: 'Base', color: p.baseColor, geometry: safeMerge(baseGeoms) });
        return parts;
      }
    }

    const effectiveTw = contentShapes.length ? tw : 20;
    const effectiveTh = contentShapes.length ? th : 10;
    const baseW = Math.max(28, effectiveTw + Number(p.paddingX) * 2 + (p.loopPos === 'left' || p.loopPos === 'right' ? holeR * 2 + 4 : 0));
    const baseH = Math.max(16, effectiveTh + Number(p.paddingY) * 2 + (p.loopPos === 'top' ? holeR * 2 + 4 : 0));
    const cornerR = p.shapeStyle === 'pill' ? Math.min(baseW, baseH) / 2 : Math.min(4.5, baseH / 3);

    let holeX = 0;
    let holeY = 0;
    let textShiftX = 0;
    let textShiftY = 0;

    if (p.loopPos === 'left') {
      holeX = -baseW / 2 + holeR + lugMargin;
      textShiftX = (holeR + lugMargin) * 0.65;
    } else if (p.loopPos === 'right') {
      holeX = baseW / 2 - holeR - lugMargin;
      textShiftX = -(holeR + lugMargin) * 0.65;
    } else if (p.loopPos === 'top') {
      holeY = baseH / 2 - holeR - lugMargin;
      textShiftY = -(holeR + lugMargin) * 0.65;
    }

    if (contentShapes.length) {
      translateShapes(contentShapes, textShiftX, textShiftY);
    }

    const baseShape = roundedRectShape(baseW, baseH, cornerR, 0, 0);
    if (p.loopPos !== 'none') {
      baseShape.holes.push(circleHolePath(holeR, holeX, holeY));
    }

    baseGeoms.push(extrudeShapes(baseShape, baseDepth, 0, 24));

    // Optional middle rim/layer
    if (p.layers === '3' && midDepth > 0.05) {
      const midW = Math.max(10, baseW - 2.4);
      const midH = Math.max(8, baseH - 2.4);
      const midR = Math.max(1, cornerR - 1.2);
      const midShape = roundedRectShape(midW, midH, midR, 0, 0);
      if (p.loopPos !== 'none') {
        midShape.holes.push(circleHolePath(holeR, holeX, holeY));
      }
      const midGeo = extrudeShapes(midShape, midDepth, baseDepth, 24);
      if (p.layers === '1') baseGeoms.push(midGeo);
      else parts.push({ name: 'Accent Layer', color: p.midColor, geometry: midGeo });
    }

    const textZ = baseDepth + midDepth;
    if (contentShapes.length) {
      if (p.textMode === 'engraved') {
        // Raised border surround on top layer leaving text inset
        const rimOuter = roundedRectShape(baseW - 1.2, baseH - 1.2, Math.max(1, cornerR - 0.6), 0, 0);
        const rimInner = roundedRectShape(baseW - 4.4, baseH - 4.4, Math.max(0.5, cornerR - 2.2), 0, 0);
        rimOuter.holes.push(rimInner);
        const rimGeo = extrudeShapes(rimOuter, txtDepth, textZ, 24);
        const txtGeo = extrudeShapes(contentShapes, txtDepth * 0.6, textZ, 18);
        if (p.layers === '1') {
          baseGeoms.push(rimGeo, txtGeo);
        } else {
          parts.push({ name: 'Text & Frame', color: p.textColor, geometry: safeMerge([rimGeo, txtGeo]) });
        }
      } else {
        const txtGeo = extrudeShapes(contentShapes, txtDepth, textZ, 18);
        if (p.layers === '1') {
          baseGeoms.push(txtGeo);
        } else {
          parts.push({ name: 'Text', color: p.textColor, geometry: txtGeo });
        }
      }
    }

    parts.unshift({ name: 'Base', color: p.baseColor, geometry: safeMerge(baseGeoms) });
    return parts;
  },
};
