export const CATEGORIES = ["Binek Araç", "SUV", "Hafif Ticari", "Taksi", "Servis Aracı", "Filo Araçları"];

export const MATERIALS = [
  "Deri görünümlü",
  "Kumaş + deri kombin",
  "Premium deri",
  "Spor dikiş",
  "Kolay temizlenebilir",
  "Filo tipi dayanıklı",
];

/**
 * Toplu ürün Excel'inin sütunları. Başlık metni değişse de `aliases` sayesinde tanınır,
 * sütun sırası serbesttir. "no" ve "images" fotoğraf eşleştirmesini yönetir.
 */
export const COLUMNS = [
  { key: "no", header: "Ürün No", width: 10, aliases: ["no", "sira no", "urun numarasi"], note: "Fotoğraf adları bu numarayla başlar: 1, 1a, 1b…" },
  { key: "images", header: "Görseller", width: 20, aliases: ["gorsel", "gorsel isimleri", "gorsel adi", "fotograf", "fotograflar", "resim", "resimler"], note: "Fotoğraf adlarını virgülle yazın: 1, 1a, 1b\nİlk yazılan kapak olur. Boş bırakırsanız Ürün No ile başlayan fotoğraflar kendiliğinden gelir." },
  { key: "title", header: "Ürün Adı", width: 42, required: true, aliases: ["ad", "adi", "urun", "baslik", "urun ismi"], note: "ZORUNLU. Örn. Fiat Egea Deri Görünümlü Koltuk Kılıfı" },
  { key: "category", header: "Kategori", width: 17, list: "categories", aliases: ["arac tipi"], note: "Listeden seçin." },
  { key: "material", header: "Malzeme", width: 23, list: "materials", aliases: ["kumas", "malzeme turu"], note: "Listeden seçin." },
  { key: "vehicleBrand", header: "Araç Markası", width: 16, list: "brands", aliases: ["marka", "arac marka"], note: "Örn. Fiat. Her araca uyuyorsa boş bırakın." },
  { key: "vehicleModel", header: "Araç Modeli", width: 18, aliases: ["model", "arac model"], note: "Örn. Egea. Birden fazlaysa virgülle: Egea, Linea" },
  { key: "vehicleYears", header: "Model Yılı", width: 13, aliases: ["yil", "yillar", "model yillari"], note: "Örn. 2015-2024 veya 2020+" },
  { key: "color", header: "Renk", width: 18, aliases: ["renkler", "renk dikis"], note: "Örn. Siyah, kırmızı dikiş" },
  { key: "priceAmount", header: "Fiyat (₺)", width: 12, price: true, aliases: ["fiyat", "satis fiyati", "fiyat tl"], note: "Yalnız rakam. Boşsa sitede “Teklif alınız” yazar." },
  { key: "discountPriceAmount", header: "İndirimli Fiyat (₺)", width: 16, price: true, aliases: ["indirimli fiyat", "indirimli", "kampanya fiyati"], note: "Normal fiyattan düşük olmalı. İndirim yoksa boş." },
  { key: "priceText", header: "Fiyat Notu", width: 20, aliases: ["fiyat aciklamasi"], note: "Örn. Montaj dahil" },
  { key: "description", header: "Açıklama", width: 60, wrap: true, aliases: ["urun aciklamasi", "detay"], note: "En az 2-3 cümle yazın. 40 karakterden kısa açıklamalı ürünü Google'a göndermiyoruz." },
  { key: "features", header: "Öne Çıkan Özellikler", width: 42, wrap: true, aliases: ["ozellikler", "maddeler"], note: "Her özelliği | ile ayırın: Terletmez | Silinebilir | Araca özel kalıp" },
  { key: "sku", header: "Ürün Kodu", width: 14, aliases: ["stok kodu", "kod", "sku"], note: "İsteğe bağlı. Aynı kodla tekrar yüklerseniz ürün güncellenir, ikinci kez eklenmez." },
  { key: "isActive", header: "Yayında", width: 10, bool: true, aliases: ["yayin", "aktif"], note: "Evet / Hayır. Boşsa Evet." },
  { key: "isFeatured", header: "Öne Çıkan", width: 11, bool: true, aliases: ["one cikar", "vitrin"], note: "Evet / Hayır. Boşsa Hayır." },
  { key: "sortOrder", header: "Sıra", width: 8, aliases: ["siralama"], note: "Küçük sayı önce görünür. Boş bırakılabilir." },
  { key: "seoTitle", header: "Google Başlığı", width: 38, aliases: ["seo baslik", "seo basligi", "meta baslik"], note: "İsteğe bağlı, en çok 60 karakter." },
  { key: "seoDescription", header: "Google Açıklaması", width: 48, wrap: true, aliases: ["seo aciklama", "seo aciklamasi", "meta aciklama"], note: "İsteğe bağlı, en çok 155 karakter." },
  { key: "id", header: "Sistem Kimliği", width: 22, locked: true, aliases: ["id", "kimlik"], note: "DOKUNMAYIN. Mevcut ürünü güncellemek için panel doldurur; yeni üründe boş kalır." },
];

export const MAX_ROWS = 1000;
export const MAX_IMAGES = 12;
