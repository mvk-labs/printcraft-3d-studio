import { createI18n } from './core/i18n.js';
import { StudioViewport } from './core/scene.js';
import { FontEngine } from './core/fontEngine.js';
import { exportPartsToBinaryStl } from './core/exporterStl.js';
import { exportPartsTo3mf } from './core/exporter3mf.js';
import { keychainGenerator } from './generators/keychain.js';
import { boxGenerator } from './generators/box.js';
import { businessCardGenerator } from './generators/businessCard.js';
import { keycapGenerator } from './generators/keycap.js';
import { magnetGenerator } from './generators/magnet.js';
import { clickerGenerator } from './generators/clicker.js';
import { musicCodeGenerator } from './generators/musicCode.js';

const GENERATORS = [
  keychainGenerator,
  boxGenerator,
  businessCardGenerator,
  keycapGenerator,
  magnetGenerator,
  clickerGenerator,
  musicCodeGenerator,
];

const TOOL_ICONS = {
  keychain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="12" r="4"/><path d="M12 12h9v3h-3v-3"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.3 7l8.7 5 8.7-5M12 22V12"/></svg>',
  businessCard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 10h6M6 14h4M16 10h2v4h-2z"/></svg>',
  keycap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 6h14l2 12H3L5 6z"/><path d="M9 10h6"/></svg>',
  magnet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 4v7a6 6 0 0 0 12 0V4"/><path d="M6 8h4M14 8h4"/></svg>',
  clicker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="9" width="16" height="11" rx="2"/><path d="M7 9V5h10v4"/><path d="M12 5v4"/></svg>',
  musicCode: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/></svg>',
};

const i18n = createI18n('tr');
const fontEngine = new FontEngine();
const viewport = new StudioViewport(document.getElementById('viewportContainer'));

const stateByTool = {};
for (const gen of GENERATORS) {
  stateByTool[gen.id] = { ...gen.defaults };
}

let activeId = GENERATORS[0].id;
let buildTimer = null;
let lastParts = [];
let buildCounter = 0;

const el = {
  toolList: document.getElementById('toolList'),
  toolTitle: document.getElementById('toolTitle'),
  toolDesc: document.getElementById('toolDesc'),
  controls: document.getElementById('controlsContainer'),
  dimsChip: document.getElementById('dimsChip'),
  partsChip: document.getElementById('partsChip'),
  statusText: document.getElementById('statusText'),
  btnWireframe: document.getElementById('btnWireframe'),
  btnResetCam: document.getElementById('btnResetCam'),
  btnExportStl: document.getElementById('btnExportStl'),
  btnExport3mf: document.getElementById('btnExport3mf'),
  navLabel: document.getElementById('navLabel'),
  brandSub: document.getElementById('brandSub'),
  uploadFontLabel: document.getElementById('uploadFontLabel'),
  globalFontInput: document.getElementById('globalFontInput'),
  viewportHint: document.getElementById('viewportHint'),
};

function currentGen() {
  return GENERATORS.find((g) => g.id === activeId) || GENERATORS[0];
}

function imageFileToGrid(file, maxGrid = 28) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const ratio = img.width / Math.max(1, img.height);
      const cols = ratio >= 1 ? maxGrid : Math.max(8, Math.round(maxGrid * ratio));
      const rows = ratio >= 1 ? Math.max(8, Math.round(maxGrid / ratio)) : maxGrid;
      const canvas = document.createElement('canvas');
      canvas.width = cols;
      canvas.height = rows;
      const ctx2d = canvas.getContext('2d');
      ctx2d.fillStyle = '#ffffff';
      ctx2d.fillRect(0, 0, cols, rows);
      ctx2d.drawImage(img, 0, 0, cols, rows);
      const px = ctx2d.getImageData(0, 0, cols, rows).data;
      const cells = [];
      for (let i = 0; i < cols * rows; i++) {
        const r = px[i * 4];
        const g = px[i * 4 + 1];
        const b = px[i * 4 + 2];
        const a = px[i * 4 + 3];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        cells.push(a > 60 && lum < 0.62 ? 1 : 0);
      }
      resolve({ cols, rows, cells });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image load failed'));
    };
    img.src = url;
  });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderSidebar() {
  el.toolList.innerHTML = '';
  for (const gen of GENERATORS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-btn' + (gen.id === activeId ? ' active' : '');
    btn.innerHTML = `${TOOL_ICONS[gen.id] || ''}<span>${i18n.t(`tools.${gen.id}.name`)}</span>`;
    btn.addEventListener('click', () => {
      activeId = gen.id;
      renderSidebar();
      renderControls();
      scheduleBuild(true);
    });
    el.toolList.appendChild(btn);
  }
}

function renderStaticTexts() {
  const tr = i18n.lang === 'tr';
  el.navLabel.textContent = i18n.t('toolsTitle');
  el.brandSub.textContent = tr ? 'Açık Kaynak Stüdyo' : 'Open-Source Studio';
  el.uploadFontLabel.textContent = tr ? '+ Font' : '+ Font';
  el.btnWireframe.textContent = i18n.t('wireframe');
  el.btnResetCam.textContent = i18n.t('resetCamera');
  el.btnExportStl.textContent = i18n.t('exportStl');
  el.btnExport3mf.textContent = i18n.t('export3mf');
  el.viewportHint.textContent = tr
    ? 'Sol tık: Döndür · Sağ tık: Kaydır · Tekerlek: Yakınlaş · Z=0 baskı tablası (256×256 mm)'
    : 'Left drag: Orbit · Right drag: Pan · Scroll: Zoom · Z=0 print bed (256×256 mm)';
}

function renderControls() {
  const gen = currentGen();
  const state = stateByTool[gen.id];
  const fonts = fontEngine.getList();

  el.toolTitle.textContent = i18n.t(`tools.${gen.id}.name`);
  el.toolDesc.textContent = i18n.t(`tools.${gen.id}.desc`);
  el.controls.innerHTML = '';

  const fields = gen.schema(i18n, fonts);
  for (const f of fields) {
    if (f.type === 'color') {
      const wrap = document.createElement('div');
      wrap.className = 'field color-field';
      const lbl = document.createElement('label');
      lbl.textContent = f.label;
      const inp = document.createElement('input');
      inp.type = 'color';
      inp.value = state[f.key] || '#ffffff';
      inp.addEventListener('input', () => {
        state[f.key] = inp.value;
        scheduleBuild(false);
      });
      wrap.append(lbl, inp);
      el.controls.appendChild(wrap);
      continue;
    }

    if (f.type === 'checkbox') {
      const wrap = document.createElement('label');
      wrap.className = 'field checkbox-field';
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = Boolean(state[f.key]);
      inp.addEventListener('change', () => {
        state[f.key] = inp.checked;
        scheduleBuild(false);
      });
      const span = document.createElement('span');
      span.style.fontSize = '12.5px';
      span.textContent = f.label;
      wrap.append(inp, span);
      el.controls.appendChild(wrap);
      continue;
    }

    const wrap = document.createElement('div');
    wrap.className = 'field';

    if (f.type === 'range') {
      const row = document.createElement('div');
      row.className = 'field-row';
      const lbl = document.createElement('label');
      lbl.textContent = f.label;
      const valSpan = document.createElement('span');
      valSpan.className = 'range-val';
      valSpan.textContent = state[f.key];
      row.append(lbl, valSpan);

      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = f.min;
      inp.max = f.max;
      inp.step = f.step;
      inp.value = state[f.key];
      inp.addEventListener('input', () => {
        state[f.key] = Number(inp.value);
        valSpan.textContent = inp.value;
        scheduleBuild(false);
      });
      wrap.append(row, inp);
    } else if (f.type === 'text') {
      const lbl = document.createElement('label');
      lbl.textContent = f.label;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.value = state[f.key] ?? '';
      inp.addEventListener('input', () => {
        state[f.key] = inp.value;
        scheduleBuild(false);
      });
      wrap.append(lbl, inp);
    } else if (f.type === 'textarea') {
      const lbl = document.createElement('label');
      lbl.textContent = f.label;
      const inp = document.createElement('textarea');
      inp.rows = f.rows || 2;
      inp.value = state[f.key] ?? '';
      inp.addEventListener('input', () => {
        state[f.key] = inp.value;
        scheduleBuild(false);
      });
      wrap.append(lbl, inp);
    } else if (f.type === 'select') {
      const lbl = document.createElement('label');
      lbl.textContent = f.label;
      const sel = document.createElement('select');
      for (const opt of f.options || []) {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (String(state[f.key]) === String(opt.value)) o.selected = true;
        sel.appendChild(o);
      }
      sel.addEventListener('change', () => {
        state[f.key] = sel.value;
        scheduleBuild(false);
      });
      wrap.append(lbl, sel);
    } else if (f.type === 'file') {
      const lbl = document.createElement('label');
      lbl.textContent = f.label;
      const btn = document.createElement('label');
      btn.className = 'file-btn';
      btn.textContent = i18n.lang === 'tr' ? 'Dosya Seç...' : 'Choose File...';
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = f.accept || '*';
      inp.hidden = true;
      inp.addEventListener('change', async () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        if (f.key === 'imageGrid') {
          state.imageGrid = await imageFileToGrid(file);
          state.artworkMode = 'image';
          renderControls();
        } else {
          state[f.key] = await file.text();
          if (state.legendMode !== undefined) state.legendMode = 'svg';
          if (state.artworkMode !== undefined) state.artworkMode = 'svg';
          renderControls();
        }
        scheduleBuild(false);
      });
      btn.appendChild(inp);
      wrap.append(lbl, btn);
    } else if (f.type === 'spotifyFetch') {
      const lbl = document.createElement('label');
      lbl.textContent = f.label;
      const row = document.createElement('div');
      row.className = 'spotify-box';
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.placeholder = f.placeholder || '';
      inp.value = state.spotifyUrl || '';
      inp.addEventListener('input', () => {
        state.spotifyUrl = inp.value;
      });
      const goBtn = document.createElement('button');
      goBtn.type = 'button';
      goBtn.className = 'btn-secondary btn-sm';
      goBtn.textContent = i18n.lang === 'tr' ? 'Getir' : 'Fetch';
      const msg = document.createElement('div');
      msg.className = 'spotify-msg';
      if (state.fetchedTitle) msg.textContent = `✓ ${state.fetchedTitle}`;

      goBtn.addEventListener('click', async () => {
        if (!window.printcraftApi || !window.printcraftApi.fetchSpotifyCode) return;
        msg.textContent = i18n.lang === 'tr' ? 'Spotify kodu alınıyor...' : 'Fetching...';
        const res = await window.printcraftApi.fetchSpotifyCode(inp.value);
        if (res && res.ok) {
          state.fetchedSvg = res.svg;
          if (res.title) {
            state.fetchedTitle = res.title;
            state.labelText = res.title;
          }
          msg.textContent = `✓ ${res.title || res.uri}` + (res.fromCache ? ' (önbellek)' : '');
          renderControls();
          scheduleBuild(false);
        } else {
          msg.textContent = (res && res.error) || 'Hata';
        }
      });

      row.append(inp, goBtn);
      wrap.append(lbl, row, msg);
    } else if (f.type === 'button') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-ghost btn-sm';
      btn.style.width = '100%';
      btn.textContent = f.label;
      btn.addEventListener('click', () => {
        if (typeof f.onClick === 'function') f.onClick(state);
        renderControls();
        scheduleBuild(false);
      });
      wrap.append(btn);
    }

    el.controls.appendChild(wrap);
  }
}

function scheduleBuild(autoFrame = false) {
  if (buildTimer) clearTimeout(buildTimer);
  buildTimer = setTimeout(() => runBuild(autoFrame), 35);
}

async function runBuild(autoFrame) {
  const token = ++buildCounter;
  const gen = currentGen();
  const state = stateByTool[gen.id];
  el.statusText.textContent = i18n.t('generating');

  try {
    const parts = await gen.build(state, { fontEngine });
    if (token !== buildCounter) return;
    lastParts = parts.filter((p) => p && p.geometry);
    const bounds = viewport.setParts(lastParts, autoFrame);

    if (bounds && !bounds.isEmpty()) {
      const dx = (bounds.max.x - bounds.min.x).toFixed(1);
      const dy = (bounds.max.y - bounds.min.y).toFixed(1);
      const dz = (bounds.max.z - bounds.min.z).toFixed(1);
      el.dimsChip.textContent = `${dx} × ${dy} × ${dz} mm`;
    } else {
      el.dimsChip.textContent = '—';
    }
    const pLabel = i18n.lang === 'tr' ? 'Parça' : 'Parts';
    el.partsChip.textContent = `${lastParts.length} ${pLabel}`;
    el.statusText.textContent = i18n.t('ready');
  } catch (err) {
    console.error(err);
    el.statusText.textContent = 'Hata: ' + (err && err.message ? err.message : String(err));
  }
}

el.btnWireframe.addEventListener('click', () => {
  const next = !viewport.wireframe;
  viewport.setWireframe(next);
  el.btnWireframe.classList.toggle('active', next);
});

el.btnResetCam.addEventListener('click', () => viewport.resetCamera());

el.btnExportStl.addEventListener('click', () => {
  if (!lastParts.length) return;
  const blob = exportPartsToBinaryStl(lastParts);
  triggerDownload(blob, `printcraft-${activeId}.stl`);
});

el.btnExport3mf.addEventListener('click', () => {
  if (!lastParts.length) return;
  const blob = exportPartsTo3mf(lastParts);
  triggerDownload(blob, `printcraft-${activeId}.3mf`);
});

el.globalFontInput.addEventListener('change', async () => {
  const file = el.globalFontInput.files && el.globalFontInput.files[0];
  if (!file) return;
  const ab = await file.arrayBuffer();
  const id = await fontEngine.registerCustomFont(file.name, ab);
  const st = stateByTool[activeId];
  if (st && 'fontId' in st) st.fontId = id;
  renderControls();
  scheduleBuild(false);
});

document.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.lang-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    i18n.setLang(btn.dataset.lang);
    renderStaticTexts();
    renderSidebar();
    renderControls();
    scheduleBuild(false);
  });
});

// Expose verification hook for automated testing
window.__printcraftDebug = {
  getToolIds: () => GENERATORS.map((g) => g.id),
  selectTool: async (id) => {
    activeId = id;
    renderSidebar();
    renderControls();
    await runBuild(true);
    return {
      id,
      parts: lastParts.length,
      stlBytes: exportPartsToBinaryStl(lastParts).size,
      threemfBytes: exportPartsTo3mf(lastParts).size,
    };
  },
};

(async function bootstrap() {
  await fontEngine.init();
  renderStaticTexts();
  renderSidebar();
  renderControls();
  await runBuild(true);
})();
