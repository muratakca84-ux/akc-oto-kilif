// Ana sayfa bölümleri: sıra ve görünürlük panelden değişir (settings/site.homeLayout = [{ id, on }]).
export const HOME_SECTIONS = [
  { id: "ozet", label: "Öne çıkanlar", note: "Dört kısa madde ve araç grupları" },
  { id: "atolye", label: "3D atölye", note: "Kaydırdıkça giyinen koltuk, malzeme ve renk seçimi" },
  { id: "hizmetler", label: "Hizmetler", note: "Hizmet sayfalarına giden satırlar" },
  { id: "urunler", label: "Atölyeden modeller", note: "Öne çıkan ürünler; ürün yoksa görünmez" },
  { id: "oncesonra", label: "Önce / sonra", note: "Galeride “önce” fotoğrafı olan işler; yoksa görünmez" },
  { id: "neden", label: "Neden biz", note: "Görsel ve maddeler" },
  { id: "galeri", label: "Uygulamalar", note: "Yatay kayan galeri" },
  { id: "guvence", label: "Güvence", note: "Dört söz" },
  { id: "araclar", label: "Araç, bölge, rehber", note: "Google için önemli iç bağlantılar" },
  { id: "yorumlar", label: "Müşteri yorumları", note: "Yayınlanan yorum varsa görünür" },
  { id: "sss", label: "Sık sorulanlar", note: "Soru ve cevaplar" },
  { id: "iletisim", label: "Teklif formu ve iletişim", note: "Her zaman açık", locked: true },
];

/** Kayıtlı düzeni bilinen bölümlerle tamamlar: silinen bölüm atılır, yeni bölüm varsayılan yerine girer. */
export function resolveLayout(saved) {
  const known = new Map(HOME_SECTIONS.map((item) => [item.id, item]));
  const seen = new Set();
  const list = (Array.isArray(saved) ? saved : [])
    .filter((item) => known.has(item?.id) && !seen.has(item.id) && seen.add(item.id))
    .map((item) => ({ id: item.id, on: known.get(item.id).locked || item.on !== false }));
  HOME_SECTIONS.forEach((item, index) => {
    if (seen.has(item.id)) return;
    const before = HOME_SECTIONS.slice(0, index).reverse().find((other) => list.some((entry) => entry.id === other.id));
    list.splice(before ? list.findIndex((entry) => entry.id === before.id) + 1 : 0, 0, { id: item.id, on: true });
  });
  return list;
}
