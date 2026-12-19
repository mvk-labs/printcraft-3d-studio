export const TRANSLATIONS = {
  tr: {
    appName: 'PrintCraft 3D Studio',
    appSubtitle: 'Telifsiz Açık Kaynak 3D Baskı Tasarım Stüdyosu',
    toolsTitle: 'Araçlar',
    exportStl: 'STL İndir',
    export3mf: '3MF İndir (Çok Renkli)',
    resetCamera: 'Kamerayı Sıfırla',
    wireframe: 'Tel Kafes',
    dimensions: 'Boyutlar',
    partsCount: 'Parça / Renk',
    generating: '3D Model Oluşturuluyor...',
    ready: 'Hazır — Baskıya uygun (Z=0 taban)',
    uploadFont: 'Özel Font (.ttf / .otf)',
    uploadSvg: 'Özel SVG Yükle',
    uploadImage: 'Görsel Yükle (PNG/JPG)',
    colorBase: 'Taban Rengi',
    colorBorder: 'Ara Katman / Çerçeve',
    colorText: 'Yazı / Üst Katman',
    colorLid: 'Kapak Rengi',
    colorAccent: 'Vurgu / QR Rengi',
    tools: {
      keychain: { name: 'İsim Anahtarlığı', desc: '1–3 renkli kontur veya kapsül anahtarlık' },
      box: { name: 'Kutu Tasarımcısı', desc: 'Geçmeli, kızaklı veya bölmeli 3D kutular' },
      businessCard: { name: 'Kartvizit & QR/NFC', desc: 'Yerel QR kodlu ve NFC yuvalı 3D kart' },
      keycap: { name: 'Tuş Kapağı (Keycap)', desc: 'MX (+) yuvalı özel yazı/SVG keycap' },
      magnet: { name: 'Magnet & Slider', desc: 'Mıknatıs yuvalı magnet ve fidget slider' },
      clicker: { name: 'Switch Clicker', desc: 'MX switch yuvası + uyumlu keycap seti' },
      musicCode: { name: 'Müzik Kodu Etiketi', desc: 'Spotify kodlu veya özel dalgalı anahtarlık' },
    },
  },
  en: {
    appName: 'PrintCraft 3D Studio',
    appSubtitle: 'Open-Source Offline 3D Print Generator Suite',
    toolsTitle: 'Generators',
    exportStl: 'Download STL',
    export3mf: 'Download 3MF (Multi-Color)',
    resetCamera: 'Reset Camera',
    wireframe: 'Wireframe',
    dimensions: 'Dimensions',
    partsCount: 'Parts / Colors',
    generating: 'Building 3D Mesh...',
    ready: 'Ready — Slicer-aligned (Z=0 bed)',
    uploadFont: 'Custom Font (.ttf / .otf)',
    uploadSvg: 'Upload Custom SVG',
    uploadImage: 'Upload Image (PNG/JPG)',
    colorBase: 'Base Color',
    colorBorder: 'Middle / Border',
    colorText: 'Text / Top Layer',
    colorLid: 'Lid Color',
    colorAccent: 'Accent / QR Color',
    tools: {
      keychain: { name: 'Name Keychain', desc: '1–3 color contour or pill name tag' },
      box: { name: 'Box Generator', desc: 'Snap, slide, or hinged boxes with dividers' },
      businessCard: { name: 'Business Card & QR', desc: 'Offline QR code & NFC pocket 3D card' },
      keycap: { name: 'Keycap Generator', desc: 'MX (+) stem keycap with text or SVG' },
      magnet: { name: 'Magnet & Slider', desc: 'Fridge magnet & magnetic fidget slider' },
      clicker: { name: 'Switch Clicker', desc: 'MX switch housing + matching keycap' },
      musicCode: { name: 'Music Code Tag', desc: 'Spotify code or custom waveform keychain' },
    },
  },
};

export function createI18n(initialLang = 'tr') {
  let lang = initialLang === 'en' ? 'en' : 'tr';
  return {
    get lang() { return lang; },
    setLang(next) { lang = next === 'en' ? 'en' : 'tr'; },
    t(key) {
      const parts = key.split('.');
      let cur = TRANSLATIONS[lang];
      for (const p of parts) {
        cur = cur && cur[p];
      }
      return cur !== undefined ? cur : key;
    },
  };
}
