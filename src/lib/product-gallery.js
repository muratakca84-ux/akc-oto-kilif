/** Ürünün fotoğraf listesi; eski tek fotoğraflı kayıtları da kapsar. */
export function productImages(product) {
  const list = (Array.isArray(product?.images) ? product.images : [])
    .map((item) => (typeof item === "string" ? { url: item, thumb: item } : { url: item?.url || "", thumb: item?.thumb || item?.url || "" }))
    .filter((item) => item.url);
  if (list.length) return list;
  return product?.imageUrl ? [{ url: product.imageUrl, thumb: product.thumbUrl || product.imageUrl }] : [];
}

/** Belgeye yazılacak fotoğraf alanları; imageUrl kapak olarak kalır. */
export function imageFields(images) {
  return { images, imageUrl: images[0]?.url || "", thumbUrl: images[0]?.thumb || "" };
}

/** Kart için hafif ürün kaydı: uzun metinler ve fotoğraf listesi sayfaya taşınmaz. */
export function listItem(product) {
  const { images, features, seoTitle, seoDescription, ...rest } = product;
  const description = String(product.description || "").trim();
  const photos = productImages({ images, imageUrl: product.imageUrl, thumbUrl: product.thumbUrl });
  return {
    ...rest,
    description: description.length > 170 ? `${description.slice(0, 167).trimEnd()}…` : description,
    thumbUrl: photos[0]?.thumb || "",
    imageCount: photos.length,
  };
}
