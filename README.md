# PrintCraft 3D Studio

Sıfırdan geliştirilmiş, **MIT açık kaynak lisanslı**, tamamen çevrimdışı çalışan Windows 3D baskı tasarım stüdyosu.

> **7 Parametrik 3D Araç Tek Uygulamada:** İsim Anahtarlığı · Kutu Tasarımcısı · Kartvizit & QR/NFC · Tuş Kapağı (Keycap) · Magnet & Fidget Slider · Switch Clicker · Müzik Kodu Etiketi  
> Tüm modeller **`Z = 0` baskı tablasına düz oturacak şekilde (milimetre cinsinden)** üretilir ve tek tıkla Binary **`.STL`** veya çok renkli (Bambu Studio / OrcaSlicer / PrusaSlicer uyumlu) **`.3MF`** olarak indirilir.

![PrintCraft 3D Studio Ana Görünüm](docs/screenshots/01-keychain-halo.png)

---

## İndirme ve Kurulum (Windows)

Kurulum sihirbazı veya kurulumsuz tek dosyalık taşınabilir sürümü [**Releases (`v1.0.0`)**](https://github.com/mvk-labs/printcraft-3d-studio/releases/tag/v1.0.0) sayfasından indirebilirsiniz:

| Dosya | Açıklama |
| --- | --- |
| **`PrintCraft.3D.Studio-Setup.exe`** | Standart Windows kurulum sihirbazı (Başlat Menüsü + Masaüstü kısayolu) |
| **`PrintCraft.3D.Studio-Portable.exe`** | Kurulumsuz tek dosya taşınabilir sürüm (doğrudan çalıştırılır) |

---

## 7 Araç ve Özellikleri

### 1. İsim Anahtarlığı
- **Taban Şekilleri:** Kapsül (tam yuvarlak köşe), Yuvarlatılmış Dikdörtgen ve **Organik Kontur (Halo)**.
- **Yan İkon & Katmanlar:** Yazının soluna, sağına veya iki yanına kalp/yıldız/pati/taç/müzik/şimşek ikonu eklenebilir; 1, 2 veya 3 renkli katman (taban + çerçeve + yazı) desteklenir.
- **Font Desteği:** Türkçe karakter uyumlu 24 Google Fonts (`.ttf`) gömülüdür; `+ Font` butonuyla özel `.ttf`/`.otf` font yüklenebilir.

![İsim Anahtarlığı — Organik Kontur Halo](docs/screenshots/01-keychain-halo.png)

---

### 2. Kutu Tasarımcısı
- **Kapak Seçenekleri:** Üstten geçmeli (`Snap-Fit`), Kızaklı sürgülü (`Slide`), **4 Köşeli Mıknatıslı Kapak (`Magnetic`)** veya Açık Tepsi.
- **İç Bölme & Özelleştirme:** `1×1`–`6×6` bölme ızgarası, bölme yüksekliği, geçme toleransı (`0.1–0.6 mm`), kapak yazısı ve kapak ikonu ayarlanabilir.

![Kutu Tasarımcısı — 4 Köşe Mıknatıslı Kapak](docs/screenshots/02-box-magnetic.png)

---

### 3. Kartvizit & QR/NFC
- **Kart Şablonları:** **Klasik (QR + Sol Metin)**, **Üst Dalga (Split Band)**, **Çapraz Şerit (Sash)** ve **Minimal (Ortalanmış)**.
- **Yerel Çevrimdışı QR Kod:** **Web Linki / Metin**, **Wi-Fi Ağı Paylaşımı** (SSID + Şifre) veya **vCard Kişi Kartı** (Telefon + E-posta) QR kodunu internetsiz olarak 3D kabartmaya dönüştürür.
- **NFC & Askı Seçenekleri:** Kart arkasına yuvarlak veya dikdörtgen NFC etiket cebi, köşe/yaka askı deliği ve yükseltilmiş kenar çerçevesi eklenebilir. Yazılar QR kod alanına taşmayacak şekilde otomatik hizalanır.

![Kartvizit & QR/NFC](docs/screenshots/03-business-card-qr.png)

---

### 4. Tuş Kapağı (Keycap)
- **Tuş Profilleri & Boyutlar:** **Standart Eğimli**, **Düşük Profil (Low `6.2 mm`)**, **Yuvarlak Konik (`DSA/SA`)**, **Yuvarlak Düz** ve **Kare Dik** profilleri; `1U`–`6.5U` (`1.75U`, `2U 1/3 Stem`, `2.75U`, `6U/6.25U/6.5U`) boyutları; gerçek Cherry MX `+` stem ve **F/J Hizalama Çıkıntısı (Çizgi / Nokta)**.
- **Düzgün Eğimli Gövde & Çok Renkli Baskı:** Merdiven basamağı olmadan pürüzsüz eğimli yan duvarlara sahiptir; **Kabartma (Üstte)** veya **Düz Gömülü (`Flush` — AMS/MMU çok renkli baskı)** modunda yazı, ikon veya özel `.svg` eklenebilir.

![Tuş Kapağı — Pürüzsüz Eğimli 1U Keycap](docs/screenshots/04-keycap-esc.png)

---

### 5. Magnet & Fidget Slider
- **Buzdolabı Magneti Modu:** Yuvarlak, kare, **dikdörtgen (`En × Boy`)**, altıgen, **yıldız** veya kalp taban; arkasında **Açık Arka Cep**, **İçe Gömülü (Pause Baskı)** veya **Düz Taban (Yuvasız)** seçenekleriyle 1 veya 2 yuvarlak/blok mıknatıs cebi; üstte yazı, hazır ikon, özel `.svg` veya PNG/JPG piksel kabartma.
- **Fidget Slider Modu:** Ray kılavuzlu, 3'er mıknatıs yuvalı 2 parçalı manyetik fidget slider seti.

![Magnet & Fidget Slider](docs/screenshots/05-magnet-slider.png)

---

### 6. Switch Clicker
- **Dizilimler & Şekiller:** Cherry MX switchler için `14 × 14 mm` yuvalı, **kapalı alt tabanlı** `1'li`, `2'li`, `3'lü`, **`2×2` Kare Grid** veya **`WASD` Oyun Seti (`4'lü`)** fidget gövdesi; yuvarlatılmış kare, yuvarlak, altıgen, kalp veya **yıldız** gövde şekilleri.
- **Tam Set:** İsteğe bağlı anahtarlık kulağı ve eşleşen `1U` keycap takımıyla birlikte çıkar.

![Switch Clicker — 3'lü Fidget Seti](docs/screenshots/06-switch-clicker.png)

---

### 7. Müzik Kodu Etiketi
- **Spotify Kodu & Çevrimdışı Mod:** İsteğe bağlı Spotify şarkı/çalma listesi linki girilip **Getir** butonuna basıldığında resmi Spotify logo + tarama çubukları 3D modele dönüşür ve yerel diske önbelleklenir (aynı linkler internetsiz tekrar açılır).
- **Tam Özelleştirme:** İnternetsiz 3 yaylı ses dalgası rozeti veya müzik notası, özel `.svg` yükleme, sol/sağ/yok delik konumu, köşe yuvarlama ve kabartma/düz gömülü stil seçenekleri sunar.

![Müzik Kodu Etiketi — Spotify Tarama Kodu](docs/screenshots/07-music-code.png)

---

## Ortak Özellikler
- **TR / EN Arayüz:** Sol alttan tek tıkla Türkçe ve İngilizce arasında geçiş yapılabilir.
- **Canlı 3D Önizleme:** `Tel Kafes (Wireframe)`, `Kamerayı Sıfırla`, sürükleyerek döndürme ve `256 × 256 mm` baskı tablası referans ızgarası.
- **Dilimleyici Hazır Çıktı:** Tek renkli baskılar için `.STL`, çok renkli (parça bazlı renk atanmış) baskılar için `.3MF`.

## Kaynak Koddan Çalıştırma ve Derleme

```bash
npm install
npm start
```

Windows kurulum (`.exe`) ve taşınabilir paketleri üretmek için:

```bash
npm run dist:win
```

## Lisans
Bu proje **MIT Lisansı** ([LICENSE](LICENSE)) ile açık kaynaklıdır. Kullanılan açık kaynak kütüphaneler ve SIL OFL / UFL statik yazı tipleri hakkında detaylar [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md) dosyasında yer alır.
