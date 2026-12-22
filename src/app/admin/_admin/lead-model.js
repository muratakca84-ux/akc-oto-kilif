// Talep durumları, telefon/WhatsApp yardımcıları ve hazır mesajlar.
export const LEAD_STATUS = {
  new: { label: "Yeni", tone: "info" },
  contacted: { label: "Görüşüldü", tone: "warning" },
  quoted: { label: "Teklif verildi", tone: "warning" },
  scheduled: { label: "Randevu", tone: "info" },
  done: { label: "Tamamlandı", tone: "success" },
  lost: { label: "Vazgeçti", tone: "neutral" },
};

export const statusOf = (lead) => (LEAD_STATUS[lead?.status] ? lead.status : "new");
export const isOpenLead = (lead) => !["done", "lost"].includes(statusOf(lead));

export function toDate(value) {
  if (!value) return null;
  const date = typeof value.toDate === "function" ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** datetime-local alanı için yerel saat metni. */
export function toLocalInput(value) {
  const date = toDate(value);
  if (!date) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const formatTime = (date) => date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
export const formatDay = (date) => date.toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" });
export const formatMoney = (value) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(value);

/** "3 saat", "2 gün" gibi bekleme süresi. */
export function waitText(value) {
  const date = toDate(value);
  if (!date) return "";
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (minutes < 60) return `${minutes} dk`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} saat`;
  return `${Math.floor(minutes / 1440)} gün`;
}

export function waNumber(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("0")) return `9${digits}`;
  if (digits.length === 10) return `90${digits}`;
  return digits;
}

export const waLink = (phone, text) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;

/** Talebin bilgileriyle doldurulan hazır WhatsApp mesajları. Bilgisi eksik olan mesaj listelenmez. */
export function leadMessages(lead) {
  const hello = `Merhaba ${lead.name || ""}`.trim();
  const car = lead.vehicle ? `${lead.vehicle} aracınız` : "aracınız";
  const date = toDate(lead.appointmentAt);
  const list = [{ key: "first", label: "İlk dönüş", text: `${hello}, AKC Oto Kılıf'tan yazıyoruz. ${car} için teklif talebinizi aldık. Koltuklarınızın bir fotoğrafını gönderebilir misiniz?` }];
  if (Number(lead.quoteAmount) > 0) {
    list.push({ key: "quote", label: "Teklif", text: `${hello}, ${car} için koltuk kılıfı teklifimiz ${formatMoney(lead.quoteAmount)}. Uygunsa randevu gününüzü belirleyelim.` });
  }
  if (date) {
    list.push({ key: "date", label: "Randevu", text: `${hello}, ${car} için randevunuz ${formatDay(date)} saat ${formatTime(date)}. Görüşmek üzere, AKC Oto Kılıf.` });
  }
  if (statusOf(lead) === "done") {
    list.push({ key: "thanks", label: "Teşekkür", text: `${hello}, bizi tercih ettiğiniz için teşekkür ederiz. Kılıfınızla ilgili bir sorunuz olursa buradan yazabilirsiniz.` });
  }
  return list;
}

/** Excel'in açtığı CSV. Formül gibi başlayan hücreler metne çevrilir. */
export function leadsToCsv(leads) {
  const cell = (value) => {
    let text = String(value ?? "").replace(/\r?\n/g, " ");
    if (/^[=+\-@\t]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const stamp = (value) => {
    const date = toDate(value);
    return date ? date.toLocaleString("tr-TR") : "";
  };
  const rows = [
    ["Tarih", "Ad", "Telefon", "E-posta", "Araç", "Durum", "Teklif (TL)", "Randevu", "Mesaj", "Not"],
    ...leads.map((lead) => [
      stamp(lead.createdAt),
      lead.name,
      lead.phone,
      lead.email,
      lead.vehicle,
      LEAD_STATUS[statusOf(lead)].label,
      lead.quoteAmount || "",
      stamp(lead.appointmentAt),
      lead.message,
      lead.adminNote,
    ]),
  ];
  return `\uFEFF${rows.map((row) => row.map(cell).join(";")).join("\r\n")}`;
}
