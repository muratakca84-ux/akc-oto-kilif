This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Toplu ürün yükleme

Panel › Toplu Yükleme: şablon indir, doldur, Excel + fotoğrafları (ya da ZIP) bırak. Fotoğraf adları Ürün No ile başlar: `1.jpg`, `1a.jpg`, `1b.jpg`.

- Çekirdek: `src/lib/bulk/` (sütunlar, okuma/eşleştirme, şablon). Test: `npm run test:toplu`.
- Gelen dosyayı panelden önce denetleyip paketlemek: `node tools/toplu-urun.mjs <klasör>` (siteye yazmaz, `yuklemeye-hazir.zip` üretir, HEIC'i JPG yapar).
- Yerel deneme: `cd tools/emu && firebase emulators:start --project demo-akc`, `node tools/emu/tohum.mjs`, `NEXT_PUBLIC_FIREBASE_EMULATOR=1 npx next dev --port 3190`.

## Ana sayfa ve panel (2026-12-23)

- **3D atölye** `src/components/home/atolye`: `seat3d.js` kodla modellenen koltuk (three.js, dış model yok), `Workshop.jsx` kaydırma + malzeme/renk seçimi. Bölüme yaklaşınca yüklenir; WebGL yoksa SVG koltuk, "hareketi azalt" açıkken durağan.
- **Aracınızı seçin** `VehicleFinder.jsx`, **yatay galeri** `ScrollStrip.jsx`, **önce/sonra** `BeforeAfter.jsx` (galeri kaydında `beforeUrl` varsa görünür). Stiller `src/app/home.css`.
- **Bölüm sırası** `src/lib/home-layout.js`, kayıt `settings/site.homeLayout`. Yeni bölüm: `HOME_SECTIONS` + `HomeClient.jsx` içindeki `sections`.
- **Panel**: talepler liste/pano/takvim (`lead-model.js`, alanlar `quoteAmount`, `appointmentAt`, `adminNote`; durumlar new/contacted/quoted/scheduled/done/lost), ⌘K arama, yeni talep uyarısı (panel açıkken), malzeme/renk düzenleyici, canlı önizleme (`/?onizleme=1`, yalnız aynı kökten çerçevede, postMessage).
- `adminNote` talep belgesinde durur; müşteri kendi talebini okuyabildiği için gizli bilgi yazılmaz.

## Genel bakış ve Canlı ekran (2026-12-23)

- `src/app/admin/_admin/OverviewTab.jsx`: karşılama + 3D koltuk, sayaçlar, 14 günlük alan grafiği (talep/ziyaret), site hazırlığı halkası, talepten teslime akışı, haftalık randevular, canlı akış.
- `LiveScreen.jsx`: tam ekran TV panosu (üst çubuk, Genel bakış veya ⌘K). Yeni talepte koltuk müşterinin seçtiği renkle baştan giyinir. Müşteri soyadı kısaltılır, telefon gösterilmez. Aylık hedef ve ses tercihi o cihazın tarayıcısında saklanır.
- Hesaplar `overview-data.js`, canlı ziyaret ve saat `live-hooks.js`, stiller `src/app/admin-overview.css`. Koltuk sitedeki `seat3d.js` ile aynıdır (`SeatStage.jsx`).
- Ziyaretler `analyticsEvents` kaydından okunur (yalnız çerez izni verenler). Kurallar okumaya izin vermezse ziyaret kutuları gizlenir.

## Panel uygulaması: ana ekrana ekleme (2026-12-23)

- Manifest `/panel.webmanifest`, servis çalışanı `/panel-sw.js` (ikisi de route; App Hosting `public/` kökünü yayınlamayabiliyor). Servis çalışanı yalnız `/admin` kapsamındadır ve hiçbir şeyi önbelleğe almaz; bağlantı yoksa uyarı sayfası gösterir.
- Kurulum penceresi `_admin/InstallDialog.jsx`, durum `use-install.js`, stiller `src/app/admin-app.css` (telefon alt menüsü dahil).
- Simge ve iPhone açılış görselleri `public/images/panel/`; logo değişince `node tools/panel-app/simgeler.mjs`.
- Kısayollar: `/admin#leads`, `#canli`, `#products`, `#bulk`; bildirim bağlantısı `#talep=<id>`.
- Uygulama içinde oturum kalıcıdır, tarayıcıda pencereyle kapanır (`src/lib/installed-app.js`).
- **Kapalıyken bildirim (Web Push):** form talebi kaydedince `/api/talep-bildir` çağrılır, `src/lib/panel-push.js` kayıtlı cihazlara gönderir. Cihaz kaydı `/api/panel-bildirim` (yönetici oturumu ister), panel tarafı `_admin/use-push.js`. Sunucu App Hosting'in kendi kimliğiyle (Admin SDK) çalışır; ayrı gizli anahtar gerekmez. Koleksiyonlar `panelSunucu`, `panelAboneler`, `panelBildirim` yalnız sunucudan kullanılır, istemci kurallarında açılmamalı.

## Analitik (canlı ziyaret raporu)

- **Kayıt:** yalnız çerez izni verilince. `AnalyticsTracker` → `src/lib/visit-recorder.js` → `POST /api/olay` → Firestore `analyticsEvents` (pageview, contact, vehicle, material, form) ve `analyticsLive/{ziyaret}` (şu an sitede olanlar; 30 sn'de bir yenilenir, 80 sn sonra düşer). IP, ad, telefon yazılmaz. Sunucu yazamazsa sayfa görüntüleme eski yoldan doğrudan Firestore'a gider.
- **Okuma:** `GET /api/analitik` (yönetici oturumu). Panel ilk istekte dönemi, sonra 8 saniyede bir yalnız yeni kayıtları alır (`_admin/use-traffic.js`). Sunucu yanıt vermezse doğrudan Firestore dinlenir.
- **Hesaplar:** `_admin/traffic-report.js`, testi `npm run test:trafik`. Önceki dönem aynı saate kadar alınır; eski kayıtlarda ziyaret kimliği olmadığı için onlarla ziyaret karşılaştırılmaz.
- Yerelde denemek için derlemede `NEXT_PUBLIC_TRACK_LOCALHOST=true`. İzleyici olmayan tarayıcı kimlikleri (headless) bot sayılır.
