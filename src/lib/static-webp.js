// public/images altındaki varsayılan fotoğrafların aynı çözünürlükte WebP kopyaları.
// App Hosting görselleri optimize etmeden (ham) verdiği için sayfada bu kopyalar gösterilir.
// Yalnız bu sabit dosyalar eşlenir; panelden/Firestore'dan gelen adresler olduğu gibi kalır.
// Sosyal paylaşım (og:image), site haritası ve JSON-LD özgün JPG/PNG'yi kullanmaya devam eder.
const STATIC_WEBP = {
  "/images/hero-premium-seat-covers.jpg": "/images/hero-premium-seat-covers.webp",
  "/images/seat-stitch-detail.jpg": "/images/seat-stitch-detail.webp",
  "/images/suv-seat-cover-installation.jpg": "/images/suv-seat-cover-installation.webp",
  "/images/akc-logo-square.png": "/images/akc-logo-square.webp",
};

export function webpSrc(src) {
  return (typeof src === "string" && STATIC_WEBP[src]) || src;
}
