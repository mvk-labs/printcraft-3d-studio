import { createBox, safeMerge } from './geometryUtils.js';

export function generateQrGeometry(text, sizeMm, heightMm, cx = 0, cy = 0, zBottom = 0) {
  const payload = String(text || 'https://github.com/mvk-labs/printcraft-3d-studio').trim();
  if (!payload || typeof window.qrcode !== 'function') return null;

  const qr = window.qrcode(0, 'M');
  qr.addData(payload);
  qr.make();

  const count = qr.getModuleCount();
  const cell = sizeMm / count;
  const boxes = [];
  const startX = cx - sizeMm / 2;
  const startY = cy + sizeMm / 2; // Top row first in Y-up

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        const mx = startX + (col + 0.5) * cell;
        const my = startY - (row + 0.5) * cell;
        boxes.push(createBox(cell * 1.02, cell * 1.02, heightMm, mx, my, zBottom));
      }
    }
  }

  return safeMerge(boxes);
}
