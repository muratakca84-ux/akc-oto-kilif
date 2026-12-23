// Analitik raporunun hesapları. Yalnız gerçek kayıtlardan üretilir; bilinmeyen karşılaştırma null döner.
const HOUR = 3600000;

export const RANGES = [
  [1, "Bugün", "düne"],
  [7, "7 gün", "önceki 7 güne"],
  [30, "30 gün", "önceki 30 güne"],
  [90, "90 gün", "önceki 90 güne"],
];

const isPrivate = (path) => /^\/(admin|login|register|profil)(\/|$)/.test(path);
const cleanPath = (path) => String(path || "/").split(/[?#]/)[0] || "/";
const isCatalog = (path) => /^\/(urunler|arac|araclar)(\/|$)/.test(path);

/** Yerel gün başlangıcı; yaz saati geçişinde de doğru kalsın diye takvimle hesaplanır. */
export function dayStart(time, shift = 0) {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + shift);
  return date.getTime();
}

function count(items, size = 8) {
  const map = new Map();
  items.filter(Boolean).forEach((item) => map.set(item, (map.get(item) || 0) + 1));
  return [...map.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "tr")).slice(0, size);
}

/** Etiketleri ziyaret başına bir kez sayar: aynı kişi beş kez tıklayınca beş kişi görünmesin. */
const countPerVisit = (events) => count([...new Map(events.map((item) => [`${item.sessionId}|${item.label}`, item.label])).values()]);

function measure(events, leads) {
  const views = events.filter((item) => item.eventType === "pageview");
  const visits = new Map();
  events.forEach((item) => {
    if (!item.sessionId) return;
    const visit = visits.get(item.sessionId) || { start: item.time, source: item.source, device: item.deviceType, pages: 0 };
    // Olaylar yeniden eskiye gelir; ziyaretin başlangıcı en eski olaydır.
    if (item.time <= visit.start) Object.assign(visit, { start: item.time, source: item.source });
    if (item.eventType === "pageview") visit.pages += 1;
    if (item.eventType === "pageview" ? isCatalog(item.path) : item.eventType === "vehicle" || item.eventType === "material") visit.looked = true;
    if (item.eventType === "contact") visit.contact = true;
    if (item.eventType === "form") visit.form = true;
    visits.set(item.sessionId, visit);
  });
  const all = [...visits.values()];
  const reached = all.filter((item) => item.contact || item.form).length;
  return {
    views,
    list: all,
    contactEvents: events.filter((item) => item.eventType === "contact"),
    legacy: views.some((item) => !item.sessionId),
    values: {
      visits: all.length,
      views: views.length,
      contacts: events.filter((item) => item.eventType === "contact").length,
      leads: leads.length,
      rate: all.length ? (reached / all.length) * 100 : 0,
    },
  };
}

export function buildReport({ events, leadTimes, days, now }) {
  const start = dayStart(now, 1 - days);
  const prevStart = dayStart(now, 1 - days * 2);
  // Bugün yarım gün; adil olsun diye önceki dönem de aynı saate kadar alınır.
  const prevEnd = prevStart + (now - start);

  const clean = events
    .map((item) => ({ ...item, time: +new Date(item.createdAt), path: cleanPath(item.path) }))
    .filter((item) => item.time && item.time <= now + 60000 && !isPrivate(item.path));
  const inside = (from, to) => (item) => item.time >= from && item.time <= to;
  const current = clean.filter(inside(start, now + 60000));
  const leadsIn = (from, to) => leadTimes.filter((time) => time >= from && time <= to);
  const cur = measure(current, leadsIn(start, now + 60000));
  const prev = measure(clean.filter(inside(prevStart, prevEnd)), leadsIn(prevStart, prevEnd));

  const delta = (key, comparable) => {
    const before = prev.values[key];
    if (!comparable || !before) return null;
    return key === "rate" ? cur.values.rate - before : ((cur.values[key] - before) / before) * 100;
  };
  // Eski kayıtlarda ziyaret kimliği yoktu; onlarla ziyaret ve oran karşılaştırılmaz.
  const tracked = !prev.legacy && prev.list.length > 0;

  const hourly = days === 1;
  const buckets = Array.from({ length: hourly ? 24 : days }, (_, index) => {
    const from = hourly ? start + index * HOUR : dayStart(start, index);
    const to = hourly ? from + HOUR : dayStart(start, index + 1);
    const oldFrom = hourly ? prevStart + index * HOUR : dayStart(prevStart, index);
    const oldTo = hourly ? oldFrom + HOUR : dayStart(prevStart, index + 1);
    const pick = (data, a, b) => ({
      visits: data.list.filter((item) => item.start >= a && item.start < b).length,
      views: data.views.filter((item) => item.time >= a && item.time < b).length,
      contacts: data.contactEvents.filter((item) => item.time >= a && item.time < b).length,
    });
    return { key: from, date: new Date(from), future: from > now, ...pick(cur, from, to), before: pick(prev, oldFrom, oldTo) };
  });

  const heat = Array.from({ length: 7 }, () => Array(24).fill(0));
  cur.views.forEach((item) => {
    const date = new Date(item.time);
    heat[(date.getDay() + 6) % 7][date.getHours()] += 1;
  });

  const pages = new Map();
  current.forEach((item) => {
    const page = pages.get(item.path) || { path: item.path, views: 0, contacts: 0 };
    if (item.eventType === "pageview") page.views += 1;
    if (item.eventType === "contact" || item.eventType === "form") page.contacts += 1;
    pages.set(item.path, page);
  });

  const minute = Math.floor(now / 60000);
  const minutes = Array(30).fill(0);
  clean.forEach((item) => {
    const age = minute - Math.floor(item.time / 60000);
    if (item.eventType === "pageview" && age >= 0 && age < 30) minutes[29 - age] += 1;
  });

  const of = (type) => current.filter((item) => item.eventType === type);
  return {
    values: cur.values,
    deltas: {
      visits: delta("visits", tracked),
      views: delta("views", true),
      contacts: delta("contacts", tracked),
      leads: delta("leads", true),
      rate: delta("rate", tracked),
    },
    legacy: cur.legacy,
    pagesPerVisit: cur.list.length ? cur.list.reduce((sum, item) => sum + item.pages, 0) / cur.list.length : 0,
    buckets,
    hasBefore: { visits: tracked, views: prev.values.views > 0, contacts: tracked },
    funnel: [
      ["Siteye girdi", cur.list.length],
      ["Ürün veya araç inceledi", cur.list.filter((item) => item.looked).length],
      ["WhatsApp, telefon ya da e-postaya bastı", cur.list.filter((item) => item.contact).length],
      ["Teklif formu gönderdi", cur.list.filter((item) => item.form).length],
    ],
    sources: count(cur.list.map((item) => item.source || "Doğrudan")),
    devices: count(cur.list.map((item) => item.device)),
    contacts: count(cur.contactEvents.map((item) => item.label)),
    vehicles: countPerVisit(of("vehicle")),
    materials: countPerVisit(of("material")),
    pages: [...pages.values()].sort((a, b) => b.views - a.views || b.contacts - a.contacts).slice(0, 10),
    heat,
    minutes,
    recent: clean.slice(0, 12),
  };
}
