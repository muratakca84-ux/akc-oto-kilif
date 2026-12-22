// Genel bakış ve canlı ekranın ortak hesapları. Yalnız gerçek kayıtlardan üretilir.
import { SITE_FALLBACK } from "@/lib/site-config";
import { dayKey, isOpenLead, statusOf, toDate } from "./lead-model";

const DAY = 86400000;
export const CHART_DAYS = 14;
export const STAGES = ["new", "contacted", "quoted", "scheduled", "done"];

const top = (list, size = 5) => {
  const map = new Map();
  list.filter(Boolean).forEach((item) => map.set(item, (map.get(item) || 0) + 1));
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, size);
};

const pick = (lead, key) => new RegExp(`^${key}:\\s*(.+)$`, "m").exec(lead?.message || "")?.[1].trim() || "";
export const cleanPath = (path) => String(path || "/").split(/[?#]/)[0] || "/";
const isPublic = (path) => !/^\/(admin|login|profil)(\/|$)/.test(path);

/** Müşterinin 3D koltukta seçtiği renk ve malzeme; seçmediyse ilk seçenek. */
export function leadLook(lead, settings) {
  const combos = settings.colorCombos?.length ? settings.colorCombos : SITE_FALLBACK.colorCombos;
  const fabrics = settings.fabricOptions?.length ? settings.fabricOptions : SITE_FALLBACK.fabricOptions;
  const combo = combos.find((item) => item.name === pick(lead, "Renk")) || combos[0];
  const fabric = fabrics.find((item) => item.name === pick(lead, "Malzeme")) || fabrics[0];
  return { ...combo, texture: fabric.texture || "leather", bodyTexture: "leather", label: combo.name };
}

/** Mağaza ekranında tam ad görünmesin: "Ahmet Yılmaz" → "Ahmet Y." */
export function shortName(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Yeni müşteri";
  return parts.length > 1 ? `${parts[0]} ${parts.at(-1)[0].toLocaleUpperCase("tr")}.` : parts[0];
}

export function pageName(path, products = []) {
  const clean = cleanPath(path);
  if (clean === "/") return "Ana sayfa";
  if (clean === "/urunler") return "Ürünler";
  const parts = clean.split("/").filter(Boolean);
  if (parts[0] === "urunler" && parts.length === 2) {
    const product = products.find((item) => item.id === decodeURIComponent(parts[1]));
    if (product?.title) return product.title;
  }
  const words = (parts[0] === "arac" ? parts.slice(1).join(" ") : parts.at(-1)).replaceAll("-", " ");
  return words.replace(/(^|\s)(\S)/g, (_, space, letter) => space + letter.toLocaleUpperCase("tr"));
}

export function buildStats({ leads, visits, products, now }) {
  const at = (value) => toDate(value);
  const today = dayKey(new Date(now));
  const days = Array.from({ length: CHART_DAYS }, (_, index) => {
    const date = new Date(now);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (CHART_DAYS - 1 - index));
    return { key: dayKey(date), date, leads: 0, visits: 0 };
  });
  const byDay = new Map(days.map((item) => [item.key, item]));
  const hours = Array.from({ length: 24 }, () => 0);

  const dated = leads.map((lead) => ({ lead, date: at(lead.createdAt) }));
  dated.forEach(({ date }) => {
    if (date && byDay.has(dayKey(date))) byDay.get(dayKey(date)).leads += 1;
  });
  const views = (visits || [])
    .filter((item) => item.eventType === "pageview" && isPublic(cleanPath(item.path)))
    .map((item) => ({ ...item, date: at(item.createdAt) }))
    .filter((item) => item.date);
  views.forEach((item) => {
    const key = dayKey(item.date);
    if (byDay.has(key)) byDay.get(key).visits += 1;
    if (key === today) hours[item.date.getHours()] += 1;
  });

  const open = leads.filter(isOpenLead);
  const appointments = open
    .map((lead) => ({ lead, date: at(lead.appointmentAt) }))
    .filter((item) => item.date && dayKey(item.date) >= today)
    .sort((a, b) => a.date - b.date);
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + index);
    return { key: dayKey(date), date, items: appointments.filter((item) => dayKey(item.date) === dayKey(date)) };
  });
  const month = today.slice(0, 7);
  const feed = [
    ...dated.filter((item) => item.date).map(({ lead, date }) => ({ id: `t-${lead.id}`, type: "lead", date, lead })),
    ...views.slice(0, 40).map((item) => ({ id: `z-${item.id}`, type: "visit", date: item.date, page: pageName(item.path, products), device: item.deviceType })),
  ]
    .sort((a, b) => b.date - a.date)
    .slice(0, 14);

  return {
    days,
    hours,
    week,
    appointments,
    feed,
    today: byDay.get(today),
    yesterday: days.at(-2),
    todayAppointments: week[0].items,
    late: dated.filter(({ lead, date }) => statusOf(lead) === "new" && date && now - date > DAY).length,
    quoted: open.reduce((sum, lead) => sum + (Number(lead.quoteAmount) || 0), 0),
    quotedCount: open.filter((lead) => Number(lead.quoteAmount) > 0).length,
    monthLeads: dated.filter(({ date }) => date && dayKey(date).startsWith(month)).length,
    stages: STAGES.map((status) => ({ status, count: leads.filter((lead) => statusOf(lead) === status).length })),
    vehicles: top(leads.map((lead) => [lead.vehicleBrand, lead.vehicleModel].filter(Boolean).join(" ") || lead.vehicle)),
    materials: top(leads.map((lead) => pick(lead, "Malzeme"))),
    pages: top(views.map((item) => pageName(item.path, products))),
    recentViews: views.filter((item) => now - item.date < 30 * 60000).length,
  };
}

/** Sitenin müşteriye hazır olma durumu: her madde panelden tamamlanabilir. */
export function siteHealth({ settings, products, galleryItems }) {
  const live = galleryItems.filter((item) => item.isActive !== false && item.imageUrl);
  const active = products.filter((item) => item.isActive !== false);
  return [
    { label: "Çalışma saatleri yazıyor", ok: /\d{1,2}[:.]\d{2}/.test(settings.workingHours || ""), settings: "contact" },
    { label: "Google Haritalar bağlantısı var", ok: /^https:\/\//.test(settings.googleMapsUrl || ""), settings: "contact" },
    { label: "Instagram bağlantısı var", ok: /^https:\/\//.test(settings.instagram || ""), settings: "contact" },
    { label: "Galeride en az 4 gerçek iş", ok: live.length >= 4, tab: "gallery", note: `${live.length}/4` },
    { label: "En az bir önce/sonra", ok: live.some((item) => item.beforeUrl), tab: "gallery" },
    { label: "Katalogda en az 6 ürün", ok: active.length >= 6, tab: "bulk", note: `${active.length}/6` },
    { label: "Her ürünün görseli var", ok: active.length > 0 && active.every((item) => item.imageUrl), tab: "products" },
  ];
}
