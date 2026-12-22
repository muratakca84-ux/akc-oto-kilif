const TR = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

/** Türkçe metni adres parçasına çevirir: "Fiat Egea Deri Kılıf" → "fiat-egea-deri-kilif". */
export function slugify(value, max = 80) {
  const slug = String(value ?? "")
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşüâîû]/g, (letter) => TR[letter])
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.length <= max ? slug : slug.slice(0, max).replace(/-[^-]*$/, "");
}

/** Kullanılmamış belge kimliği üretir; aynı ad varsa sonuna -2, -3 ekler. */
export function uniqueSlug(base, taken) {
  const root = slugify(base) || "urun";
  let slug = root;
  for (let n = 2; taken.has(slug); n += 1) slug = `${root}-${n}`;
  taken.add(slug);
  return slug;
}
