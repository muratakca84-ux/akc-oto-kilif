import { CATEGORIES, COLUMNS, MATERIALS, MAX_IMAGES, MAX_ROWS } from "./columns.js";
import { slugify } from "../slug.js";

const norm = (value) => slugify(value, 200).replace(/-/g, " ");
const HEADER_KEYS = new Map(COLUMNS.flatMap((column) => [column.header, ...column.aliases].map((name) => [norm(name), column.key])));
const CURRENCY = /₺|\btl\b|\btry\b/gi;

/** ExcelJS hücresini düz metne çevirir (formül, zengin metin, bağlantı, sayı). */
export function cellText(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    if (Array.isArray(value.richText)) return value.richText.map((part) => part.text).join("").trim();
    if ("result" in value) return cellText(value.result);
    if ("text" in value) return cellText(value.text);
    return "";
  }
  return String(value).replace(/\u00a0/g, " ").trim();
}

/** "1.250,50", "1250 TL", "₺4.500" → sayı. Boş → null, anlaşılmayan → NaN. */
export function parsePrice(text) {
  let value = String(text ?? "").replace(CURRENCY, "").replace(/\s/g, "");
  if (!value) return null;
  if (!/^\d[\d.,]*$/.test(value)) return NaN;
  const decimal = Math.max(value.lastIndexOf(","), value.lastIndexOf("."));
  const both = value.includes(",") && value.includes(".");
  if (both) value = `${value.slice(0, decimal).replace(/[.,]/g, "")}.${value.slice(decimal + 1)}`;
  else if (/^\d{1,3}([.,]\d{3})+$/.test(value)) value = value.replace(/[.,]/g, "");
  else value = value.replace(",", ".");
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : NaN;
}

function parseBool(text) {
  const value = norm(text);
  if (!value) return undefined;
  if (["evet", "e", "var", "1", "true", "x", "yayinda", "aktif"].includes(value)) return true;
  if (["hayir", "h", "yok", "0", "false", "pasif"].includes(value)) return false;
  return null;
}

/**
 * Fotoğraf adını karşılaştırma anahtarına indirger: "1A.JPG", "01-a.jpeg", "1 a" → "1a".
 * Rakam-rakam arasındaki tire korunur; "1-2" ile "12" karışmaz.
 */
export function imageKey(name) {
  return String(name ?? "")
    .split(/[\\/]/)
    .pop()
    .replace(/\.(jpe?g|png|webp|heic|heif|gif|bmp|tiff?|avif)$/i, "")
    .toLocaleLowerCase("tr")
    .normalize("NFC")
    .trim()
    .replace(/ı/g, "i")
    .replace(/\s+/g, " ")
    .replace(/(\d)[\s_-]+(?=[a-zçğöşü](?![a-zçğöşü]))/g, "$1")
    .replace(/^0+(?=\d)/, "");
}

const naturalCompare = (a, b) => a.localeCompare(b, "tr", { numeric: true });

/** Excel'deki "Görseller" hücresini parçalar. https bağlantıları olduğu gibi kalır. */
export function parseImageCell(text) {
  return String(text ?? "")
    .split(/[,;|\n]+|\s\/\s/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function matchList(text, options) {
  const value = norm(text);
  return options.find((option) => norm(option) === value) || "";
}

function findHeader(sheet) {
  let best = null;
  for (let rowNumber = 1; rowNumber <= Math.min(10, sheet.rowCount); rowNumber += 1) {
    const map = {};
    sheet.getRow(rowNumber).eachCell((cell, column) => {
      const key = HEADER_KEYS.get(norm(cellText(cell.value).replace(/\*/g, "")));
      if (key && !map[key]) map[key] = column;
    });
    if (map.title && (!best || Object.keys(map).length > Object.keys(best.map).length)) best = { rowNumber, map };
  }
  return best;
}

/** Çalışma kitabındaki ürün satırlarını okur ve denetler. */
export function readProductRows(workbook) {
  let found = null;
  for (const sheet of workbook.worksheets) {
    if (["ornek", "nasil doldurulur", "listeler"].includes(norm(sheet.name))) continue;
    const header = findHeader(sheet);
    if (header) {
      found = { sheet, header };
      break;
    }
  }
  if (!found) return { rows: [], error: "Bu dosyada “Ürün Adı” sütunu bulunamadı. Paneldeki şablonu indirip onu doldurun." };

  const { sheet, header } = found;
  const rows = [];
  for (let rowNumber = header.rowNumber + 1; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const raw = {};
    for (const [key, column] of Object.entries(header.map)) raw[key] = cellText(sheet.getRow(rowNumber).getCell(column).value);
    // Şablonda numaralar hazır gelir: yalnız numarası olan satır boştur.
    if (!Object.entries(raw).some(([key, value]) => value && key !== "no")) continue;
    rows.push(checkRow(raw, rowNumber));
    if (rows.length > MAX_ROWS) return { rows: [], error: `Tek dosyada en çok ${MAX_ROWS} ürün yüklenebilir. Dosyayı bölün.` };
  }

  const seen = { no: new Map(), sku: new Map(), id: new Map() };
  for (const row of rows) {
    for (const [key, label] of [["no", "Ürün No"], ["sku", "Ürün Kodu"], ["id", "Sistem Kimliği"]]) {
      const value = key === "no" ? imageKey(row.no) : row.data[key] || row[key];
      if (!value) continue;
      if (seen[key].has(value)) row.errors.push(`${label} “${value}” ${seen[key].get(value)}. satırda da var.`);
      else seen[key].set(value, row.rowNumber);
    }
  }
  return { rows, sheetName: sheet.name, error: rows.length ? "" : "Dosyada doldurulmuş ürün satırı yok." };
}

function checkRow(raw, rowNumber) {
  const errors = [];
  const warnings = [];
  const data = {};

  for (const key of ["title", "vehicleModel", "vehicleYears", "color", "priceText", "description", "sku", "seoTitle", "seoDescription"]) {
    if (raw[key]) data[key] = raw[key];
  }
  if (!raw.title) errors.push("Ürün adı boş.");
  if (raw.title?.length > 140) errors.push("Ürün adı 140 karakterden uzun.");

  if (raw.category) {
    data.category = matchList(raw.category, CATEGORIES);
    if (!data.category) errors.push(`Kategori “${raw.category}” listede yok. Seçenekler: ${CATEGORIES.join(", ")}.`);
  }
  if (raw.material) data.material = matchList(raw.material, MATERIALS) || raw.material;
  if (raw.vehicleBrand) data.vehicleBrand = raw.vehicleBrand;

  for (const [key, label] of [["priceAmount", "Fiyat"], ["discountPriceAmount", "İndirimli fiyat"]]) {
    const price = parsePrice(raw[key]);
    if (Number.isNaN(price)) errors.push(`${label} “${raw[key]}” anlaşılmadı; yalnız rakam yazın.`);
    else if (price !== null) data[key] = price;
  }
  if (data.discountPriceAmount !== undefined && data.priceAmount !== undefined && data.discountPriceAmount >= data.priceAmount) {
    errors.push("İndirimli fiyat, normal fiyattan düşük olmalı.");
  }

  for (const [key, label] of [["isActive", "Yayında"], ["isFeatured", "Öne Çıkan"]]) {
    const value = parseBool(raw[key]);
    if (value === null) errors.push(`${label} sütununa Evet ya da Hayır yazın.`);
    else if (value !== undefined) data[key] = value;
  }
  if (raw.sortOrder) {
    const order = Number(raw.sortOrder.replace(",", "."));
    if (Number.isFinite(order)) data.sortOrder = order;
    else errors.push("Sıra sayı olmalı.");
  }
  if (raw.features) {
    data.features = raw.features.split(/[|\n;]+/).map((item) => item.replace(/^[-•*\s]+/, "").trim()).filter(Boolean).slice(0, 12);
  }

  if ((raw.description || "").length < 40 && !raw.id) warnings.push("Açıklama çok kısa; ürün sitede görünür ama Google'a gönderilmez.");
  if (raw.seoTitle?.length > 60) warnings.push("Google başlığı 60 karakterden uzun, sonuçlarda kesilebilir.");
  if (raw.seoDescription?.length > 160) warnings.push("Google açıklaması 160 karakterden uzun, sonuçlarda kesilebilir.");

  return { rowNumber, no: raw.no || "", id: raw.id || "", imageText: raw.images || "", data, errors, warnings };
}

/**
 * Fotoğrafları satırlara yerleştirir. files: [{ name }]. Her satıra `images`
 * ([{ file } | { url }]) ekler, hiçbir satıra girmeyenleri `unused` olarak döner.
 */
export function placeImages(rows, files) {
  const byKey = new Map();
  const duplicates = [];
  for (const file of files) {
    const key = imageKey(file.name);
    if (byKey.has(key)) duplicates.push(file);
    else byKey.set(key, file);
  }

  const claimed = new Set(rows.flatMap((row) => parseImageCell(row.imageText).map(imageKey)));
  const used = new Set();

  // "1" → 1, 1a, 1b… (başka satırda açıkça yazılmamış olanlar)
  const family = (key) =>
    [...byKey.keys()].filter((name) => name === key || (name.startsWith(key) && /^[a-zçğöşü]$/.test(name.slice(key.length)) && !claimed.has(name))).sort(naturalCompare);

  const placed = rows.map((row) => {
    const names = parseImageCell(row.imageText);
    const images = [];
    const missing = [];
    const add = (key) => {
      const file = byKey.get(key);
      if (!images.some((item) => item.file === file)) images.push({ file });
      used.add(key);
    };

    if (names.length) {
      const only = names.length === 1 && /^\d+$/.test(imageKey(names[0]));
      for (const name of names) {
        if (/^https:\/\//i.test(name)) images.push({ url: name });
        else if (only && family(imageKey(name)).length) family(imageKey(name)).forEach(add);
        else if (byKey.has(imageKey(name))) add(imageKey(name));
        else missing.push(name);
      }
    } else if (row.no) {
      family(imageKey(row.no)).forEach(add);
    }

    return { ...row, images: images.slice(0, MAX_IMAGES), missing, overflow: Math.max(0, images.length - MAX_IMAGES) };
  });

  return { rows: placed, unused: [...byKey].filter(([key]) => !used.has(key)).map(([, file]) => file), duplicates };
}

const sameProduct = (item) => ["title", "vehicleBrand", "vehicleModel", "material", "color"].map((key) => norm(item[key])).join("~");

/** Her satır için "yeni" ya da "güncelle" kararını verir (kimlik → ürün kodu → ad + araç). */
export function planRows(rows, products) {
  const byId = new Map(products.map((item) => [item.id, item]));
  const bySku = new Map(products.filter((item) => item.sku).map((item) => [norm(item.sku), item]));
  const byName = new Map(products.map((item) => [sameProduct(item), item]));
  const targets = new Map();

  return rows.map((row) => {
    const errors = [...row.errors];
    if (row.id && !byId.has(row.id)) errors.push("Sistem Kimliği sitedeki hiçbir ürünle eşleşmiyor. Yeni ürünse bu hücreyi boşaltın.");
    const existing = byId.get(row.id) || (row.data.sku && bySku.get(norm(row.data.sku))) || (!row.id && byName.get(sameProduct(row.data))) || null;
    if (existing) {
      if (targets.has(existing.id)) errors.push(`${targets.get(existing.id)}. satırla aynı ürüne denk geliyor.`);
      else targets.set(existing.id, row.rowNumber);
      const price = row.data.priceAmount ?? existing.priceAmount;
      const discount = row.data.discountPriceAmount ?? existing.discountPriceAmount;
      if (!errors.length && discount && price && Number(discount) >= Number(price)) errors.push("Sitedeki fiyatla birlikte indirimli fiyat normal fiyattan yüksek kalıyor.");
    }
    return { ...row, errors, existing, action: existing ? "update" : "create" };
  });
}

/** Yeni ürün için eksik alanları varsayılanlarla tamamlar. */
export function createPayload(data) {
  return {
    title: "",
    category: CATEGORIES[0],
    material: "",
    vehicleBrand: "",
    vehicleModel: "",
    vehicleYears: "",
    color: "",
    description: "",
    features: [],
    sku: "",
    priceAmount: null,
    discountPriceAmount: null,
    currency: "TRY",
    priceText: "",
    showPrice: true,
    isActive: true,
    isFeatured: false,
    sortOrder: 10,
    seoTitle: "",
    seoDescription: "",
    imageUrl: "",
    thumbUrl: "",
    images: [],
    ...data,
  };
}
