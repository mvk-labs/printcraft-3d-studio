import * as THREE from 'three';
import {
  circleHolePath,
  extrudeShapes,
  roundedRectHolePath,
  roundedRectShape,
  safeMerge,
} from '../core/geometryUtils.js';
import { translateShapes } from '../core/fontEngine.js';
import { generateQrGeometry } from '../core/qrEngine.js';

export const businessCardGenerator = {
  id: 'businessCard',
  defaults: {
    template: 'classic',
    cardWidth: 85.6,
    cardHeight: 54.0,
    thickness: 1.8,
    cornerRadius: 3.5,
    fullName: 'MAKER STUDIO',
    subtitle: '3D Baskı & Elektronik',
    contactLines: 'github.com/mvk-labs\nhello@example.com',
    fontId: 'Poppins-Bold.ttf',
    nameSize: 6.2,
    showQr: true,
    qrType: 'url',
    qrData: 'https://github.com/mvk-labs/printcraft-3d-studio',
    wifiSsid: 'StudioWiFi',
    wifiPass: '12345678',
    vcardPhone: '+90 555 000 0000',
    vcardEmail: 'hello@example.com',
    qrSize: 25,
    cornerHole: 'none',
    borderFrame: false,
    nfcPocket: 'none',
    nfcSize: 26,
    textHeight: 0.6,
    baseColor: '#18181b',
    textColor: '#f8fafc',
    qrColor: '#38bdf8',
  },

  schema(i18n, fontList) {
    const tr = i18n.lang === 'tr';
    return [
      {
        key: 'template',
        type: 'select',
        label: tr ? 'Kart Şablonu' : 'Card Template',
        options: [
          { value: 'classic', label: tr ? 'Klasik (QR + Sol Metin)' : 'Classic (QR + Left Text)' },
          { value: 'split', label: tr ? 'Üst Dalga (Split Band)' : 'Split Header Band' },
          { value: 'sash', label: tr ? 'Çapraz Şerit (Sash)' : 'Diagonal Sash' },
          { value: 'minimal', label: tr ? 'Minimal (Ortalanmış)' : 'Minimal Centered' },
        ],
      },
      { key: 'fullName', type: 'text', label: tr ? 'Ad Soyad / Marka' : 'Full Name / Brand' },
      { key: 'subtitle', type: 'text', label: tr ? 'Unvan / Alt Başlık' : 'Title / Role' },
      { key: 'contactLines', type: 'textarea', label: tr ? 'İletişim Satırları' : 'Contact Lines', rows: 2 },
      { key: 'fontId', type: 'select', label: tr ? 'Yazı Tipi' : 'Font', options: fontList.map((f) => ({ value: f.id, label: f.name })) },
      { key: 'nameSize', type: 'range', label: tr ? 'İsim Boyutu (mm)' : 'Name Size (mm)', min: 4, max: 11, step: 0.2 },
      { key: 'showQr', type: 'checkbox', label: tr ? 'QR Kod Ekle' : 'Include QR Code' },
      {
        key: 'qrType',
        type: 'select',
        label: tr ? 'QR Kod Türü' : 'QR Content Type',
        options: [
          { value: 'url', label: tr ? 'Web Linki / Metin' : 'URL / Text' },
          { value: 'wifi', label: tr ? 'Wi-Fi Ağı Paylaş' : 'Wi-Fi Network Share' },
          { value: 'vcard', label: tr ? 'vCard Kişi Kartı' : 'vCard Contact' },
        ],
      },
      { key: 'qrData', type: 'text', label: tr ? 'QR Link / Metin' : 'QR URL / Text' },
      { key: 'wifiSsid', type: 'text', label: tr ? 'Wi-Fi Ağ Adı (SSID)' : 'Wi-Fi SSID' },
      { key: 'wifiPass', type: 'text', label: tr ? 'Wi-Fi Şifresi' : 'Wi-Fi Password' },
      { key: 'vcardPhone', type: 'text', label: tr ? 'vCard Telefon' : 'vCard Phone' },
      { key: 'vcardEmail', type: 'text', label: tr ? 'vCard E-posta' : 'vCard Email' },
      { key: 'qrSize', type: 'range', label: tr ? 'QR Boyutu (mm)' : 'QR Size (mm)', min: 14, max: 38, step: 1 },
      {
        key: 'cornerHole',
        type: 'select',
        label: tr ? 'Askı / Yaka Deliği' : 'Lanyard / Corner Hole',
        options: [
          { value: 'none', label: tr ? 'Yok' : 'None' },
          { value: 'topLeft', label: tr ? 'Sol Üst Köşe' : 'Top Left Hole' },
          { value: 'topCenter', label: tr ? 'Üst Orta (Yaka Kartı)' : 'Top Center Slot' },
        ],
      },
      { key: 'borderFrame', type: 'checkbox', label: tr ? 'Çerçeve Kenarlığı Ekle' : 'Add Raised Border Frame' },
      {
        key: 'nfcPocket',
        type: 'select',
        label: tr ? 'Arka NFC Etiket Yuvası' : 'Back NFC Tag Pocket',
        options: [
          { value: 'none', label: tr ? 'Yok' : 'None' },
          { value: 'circle', label: tr ? 'Yuvarlak Yuva (25-30mm)' : 'Round Pocket' },
          { value: 'rect', label: tr ? 'Dikdörtgen Yuva' : 'Rectangular Pocket' },
        ],
      },
      { key: 'nfcSize', type: 'range', label: tr ? 'NFC Yuva Çapı (mm)' : 'NFC Pocket Size (mm)', min: 16, max: 35, step: 1 },
      { key: 'cardWidth', type: 'range', label: tr ? 'Kart Genişliği (mm)' : 'Card Width (mm)', min: 65, max: 105, step: 0.5 },
      { key: 'cardHeight', type: 'range', label: tr ? 'Kart Yüksekliği (mm)' : 'Card Height (mm)', min: 40, max: 70, step: 0.5 },
      { key: 'thickness', type: 'range', label: tr ? 'Kalınlık (mm)' : 'Thickness (mm)', min: 1.0, max: 3.2, step: 0.2 },
      { key: 'textHeight', type: 'range', label: tr ? 'Kabartma Yüksekliği (mm)' : 'Relief Height (mm)', min: 0.3, max: 1.5, step: 0.1 },
      { key: 'baseColor', type: 'color', label: i18n.t('colorBase') },
      { key: 'textColor', type: 'color', label: i18n.t('colorText') },
      { key: 'qrColor', type: 'color', label: i18n.t('colorAccent') },
    ];
  },

  async build(p, ctx) {
    const W = Number(p.cardWidth);
    const H = Number(p.cardHeight);
    const T = Number(p.thickness);
    const R = Number(p.cornerRadius);
    const relH = Number(p.textHeight);

    const baseGeoms = [];
    const applyCornerHole = (sh) => {
      if (p.cornerHole === 'topLeft') sh.holes.push(circleHolePath(2.0, -W / 2 + 5, H / 2 - 5));
      else if (p.cornerHole === 'topCenter') sh.holes.push(roundedRectHolePath(12, 3, 1.4, 0, H / 2 - 4.2));
    };

    const applyNfcPocket = (sh) => {
      const topClear = p.cornerHole === 'topCenter' ? 8.0 : 3.0;
      const maxH = H - topClear * 2;
      const maxW = W - (p.cornerHole === 'topLeft' ? 12 : 6);
      if (p.nfcPocket === 'circle') {
        const rNfc = Math.max(4, Math.min(Number(p.nfcSize) / 2, maxH / 2, maxW / 2));
        sh.holes.push(circleHolePath(rNfc, 0, 0));
      } else {
        const rw = Math.max(6, Math.min(Number(p.nfcSize), maxW));
        const rh = Math.max(5, Math.min(Number(p.nfcSize) * 0.65, maxH));
        sh.holes.push(roundedRectHolePath(rw, rh, 2, 0, 0));
      }
    };

    if (p.nfcPocket === 'none') {
      const sh = roundedRectShape(W, H, R, 0, 0);
      applyCornerHole(sh);
      baseGeoms.push(extrudeShapes(sh, T, 0, 20));
    } else {
      // Bottom layer with NFC recess at Z=0..0.8mm + solid top layer above
      const recessDepth = Math.min(0.8, T * 0.45);
      const bottomShape = roundedRectShape(W, H, R, 0, 0);
      applyCornerHole(bottomShape);
      applyNfcPocket(bottomShape);
      baseGeoms.push(extrudeShapes(bottomShape, recessDepth, 0, 20));
      const topShape = roundedRectShape(W, H, R, 0, 0);
      applyCornerHole(topShape);
      baseGeoms.push(extrudeShapes(topShape, T - recessDepth, recessDepth, 20));
    }

    const parts = [{ name: 'Card Base', color: p.baseColor, geometry: safeMerge(baseGeoms) }];

    const font = await ctx.fontEngine.loadFont(p.fontId);
    const textGeoms = [];
    const accentExtraGeoms = [];
    if (p.template === 'split') {
      const band = roundedRectShape(W - 1.2, H * 0.36, Math.max(0.5, R - 0.6), 0, H * 0.31);
      accentExtraGeoms.push(extrudeShapes(band, relH * 0.45, T, 16));
    } else if (p.template === 'sash') {
      const sashPts = [
        new THREE.Vector2(-W / 2 + 4, H / 2 - 2),
        new THREE.Vector2(-W / 2 + 16, H / 2 - 2),
        new THREE.Vector2(W / 2 - 2, -H / 2 + 14),
        new THREE.Vector2(W / 2 - 2, -H / 2 + 2),
      ];
      if (THREE.ShapeUtils.isClockWise(sashPts)) sashPts.reverse();
      const sashShape = new THREE.Shape(sashPts);
      sashShape.closePath();
      accentExtraGeoms.push(extrudeShapes(sashShape, relH * 0.45, T, 8));
    }
    if (p.borderFrame) {
      const fOut = roundedRectShape(W - 1.6, H - 1.6, Math.max(0.5, R - 0.8), 0, 0);
      fOut.holes.push(roundedRectHolePath(W - 3.8, H - 3.8, Math.max(0.3, R - 1.8), 0, 0));
      textGeoms.push(extrudeShapes(fOut, relH * 0.85, T, 16));
    }
    const useQr = p.showQr && p.template !== 'minimal';
    const qrSize = useQr ? Math.min(Number(p.qrSize), H - 8) : 0;
    const qrX = W / 2 - qrSize / 2 - 5;
    const leftPad = p.cornerHole === 'topLeft' ? 8.5 : 4.5;
    const leftBound = -W / 2 + leftPad;
    const rightBound = useQr ? qrX - qrSize / 2 - 1.2 - 2.5 : W / 2 - leftPad;
    const maxTextW = Math.max(16, rightBound - leftBound);
    const textCenterX = useQr ? (leftBound + rightBound) / 2 : 0;
    const nameZ = p.template === 'split' ? T + relH * 0.45 : T;
    const nameY = p.template === 'split' ? H * 0.34 : H * 0.22;
    const subY = p.template === 'split' ? H * 0.20 : H * 0.04;

    if (p.fullName && p.fullName.trim()) {
      const { shapes } = ctx.fontEngine.fitTextShapes(font, p.fullName, Number(p.nameSize), maxTextW, H * 0.20, 0.2);
      if (shapes.length) {
        translateShapes(shapes, textCenterX, nameY);
        textGeoms.push(extrudeShapes(shapes, relH, nameZ, 14));
      }
    }

    if (p.subtitle && p.subtitle.trim()) {
      const { shapes } = ctx.fontEngine.fitTextShapes(font, p.subtitle, Number(p.nameSize) * 0.58, maxTextW, H * 0.13, 0.15);
      if (shapes.length) {
        translateShapes(shapes, textCenterX, subY);
        textGeoms.push(extrudeShapes(shapes, relH, nameZ, 12));
      }
    }

    if (p.contactLines && p.contactLines.trim()) {
      const { shapes } = ctx.fontEngine.fitTextShapes(font, p.contactLines, Number(p.nameSize) * 0.44, maxTextW, H * 0.28, 0.1, 1.35);
      if (shapes.length) {
        translateShapes(shapes, textCenterX, -H * 0.22);
        textGeoms.push(extrudeShapes(shapes, relH, T, 12));
      }
    }

    // Accent divider line
    const lineShape = roundedRectShape(Math.min(maxTextW, useQr ? W * 0.48 : W * 0.72), 0.8, 0.3, textCenterX, -H * 0.06);
    textGeoms.push(extrudeShapes(lineShape, relH, T, 8));

    if (textGeoms.length) {
      parts.push({ name: 'Text', color: p.textColor, geometry: safeMerge(textGeoms) });
    }

    if (useQr || accentExtraGeoms.length) {
      const accentParts = [...accentExtraGeoms];
      if (useQr) {
        let qrPayload = p.qrData || 'https://github.com/mvk-labs/printcraft-3d-studio';
        if (p.qrType === 'wifi') {
          qrPayload = `WIFI:T:WPA;S:${p.wifiSsid || 'WiFi'};P:${p.wifiPass || ''};;`;
        } else if (p.qrType === 'vcard') {
          qrPayload = `BEGIN:VCARD\nVERSION:3.0\nFN:${p.fullName || ''}\nTITLE:${p.subtitle || ''}\nTEL:${p.vcardPhone || ''}\nEMAIL:${p.vcardEmail || ''}\nEND:VCARD`;
        }
        const qrBacking = roundedRectShape(qrSize + 2.4, qrSize + 2.4, 1.8, qrX, 0);
        const qrGeom = generateQrGeometry(qrPayload, qrSize, relH, qrX, 0, T + 0.15);
        const qrBackGeo = extrudeShapes(qrBacking, 0.15, T, 10);
        accentParts.push(qrBackGeo, qrGeom);
      }
      parts.push({
        name: useQr ? 'QR & Accent' : 'Card Accent',
        color: p.qrColor,
        geometry: safeMerge(accentParts),
      });
    }

    return parts;
  },
};
