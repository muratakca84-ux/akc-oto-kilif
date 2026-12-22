"use client";

import { useMemo } from "react";
import AdminIcon from "./AdminIcon";
import { Card, Empty, PageHead, Stat } from "./AdminUI";
import { formatDate } from "./admin.helpers";
import DayChart from "./DayChart";
import { dayKey, formatDay, formatMoney, formatTime, isOpenLead, LEAD_STATUS, statusOf, toDate } from "./lead-model";

const DAY = 86400000;

function top(list) {
  const map = new Map();
  list.filter(Boolean).forEach((item) => map.set(item, (map.get(item) || 0) + 1));
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
}

function Bars({ items, empty }) {
  if (!items.length) return <p className="adm-muted">{empty}</p>;
  return (
    <ul className="adm-bars">
      {items.map(([label, count]) => (
        <li key={label}>
          <span className="adm-truncate">{label}</span>
          <strong>{count}</strong>
          <i style={{ width: `${(count / items[0][1]) * 100}%` }} />
        </li>
      ))}
    </ul>
  );
}

export default function OverviewTab({ counts, leads, products, settings, setActiveTab, openSettings, openLead }) {
  const recentLeads = leads.slice(0, 6);
  const missingImage = products.filter((item) => !item.imageUrl).length;
  const passive = counts.products - counts.activeProducts;

  const stats = useMemo(() => {
    const now = new Date();
    const open = leads.filter(isOpenLead);
    const today = dayKey(now);
    return {
      late: leads.filter((lead) => statusOf(lead) === "new" && toDate(lead.createdAt) && now - toDate(lead.createdAt) > DAY),
      quoted: open.reduce((sum, lead) => sum + (Number(lead.quoteAmount) || 0), 0),
      quotedCount: open.filter((lead) => Number(lead.quoteAmount) > 0).length,
      upcoming: open
        .map((lead) => ({ lead, date: toDate(lead.appointmentAt) }))
        .filter((item) => item.date && dayKey(item.date) >= today)
        .sort((a, b) => a.date - b.date)
        .slice(0, 4),
      vehicles: top(leads.map((lead) => [lead.vehicleBrand, lead.vehicleModel].filter(Boolean).join(" ") || lead.vehicle)),
      materials: top(leads.map((lead) => /^Malzeme:\s*(.+)$/m.exec(lead.message || "")?.[1].trim())),
      dates: leads.map((lead) => lead.createdAt),
    };
  }, [leads]);

  const tasks = [
    stats.late.length > 0 && { text: `${stats.late.length} talep 24 saattir cevap bekliyor`, tab: "leads", tone: "alert" },
    counts.newLeads > 0 && {
      text: `${counts.newLeads} yeni talep dönüş bekliyor`,
      tab: "leads",
      tone: "alert",
    },
    missingImage > 0 && { text: `${missingImage} ürünün görseli yok`, tab: "products", tone: "warn" },
    settings.workingHours && !/\d{1,2}[:.]\d{2}/.test(settings.workingHours) && { text: "Çalışma saatlerinde saat yazmıyor", settings: "contact", tone: "warn" },
    counts.activeGallery < 3 && { text: "Galeride 3'ten az yayında görsel var", tab: "gallery", tone: "warn" },
  ].filter(Boolean);

  return (
    <>
      <PageHead title="Genel bakış" description="Talepler, katalog ve site içeriğinin güncel durumu." />

      <div className="adm-stats">
        <Stat label="Açık talep" value={counts.openLeads} note={`${counts.newLeads} yeni`} tone={counts.newLeads ? "accent" : ""} />
        <Stat label="Yayındaki ürün" value={counts.activeProducts} note={`${passive} pasif · ${counts.products} toplam`} />
        <Stat label="Bekleyen teklif tutarı" value={formatMoney(stats.quoted)} note={`${stats.quotedCount} açık teklif`} />
        <Stat label="Galeri görseli" value={counts.activeGallery} note={`${counts.gallery} toplam`} />
      </div>

      <div className="adm-grid adm-grid--main">
        <Card title="Gelen talepler">
          <DayChart dates={stats.dates} unit="talep" />
        </Card>
        <Card
          title="Yaklaşan randevular"
          actions={
            <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setActiveTab("leads")}>
              Takvim <AdminIcon name="arrow" size={16} />
            </button>
          }
        >
          {stats.upcoming.length === 0 ? (
            <p className="adm-muted">Randevu yok. Talebi açıp tarih girince burada listelenir.</p>
          ) : (
            <ul className="adm-tasks">
              {stats.upcoming.map(({ lead, date }) => (
                <li key={lead.id}>
                  <button type="button" onClick={() => openLead(lead.id)}>
                    <AdminIcon name="calendar" size={16} />
                    <span>
                      <strong>{lead.name || "İsimsiz"}</strong> {formatDay(date)}, {formatTime(date)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="adm-grid adm-grid--main">
        <Card
          title="Son talepler"
          actions={
            <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setActiveTab("leads")}>
              Tümünü gör <AdminIcon name="arrow" size={16} />
            </button>
          }
          flush
        >
          {recentLeads.length === 0 ? (
            <Empty title="Henüz talep yok" text="Sitedeki teklif formundan gelen talepler burada listelenir." />
          ) : (
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Müşteri</th>
                  <th className="adm-hide-sm">Araç</th>
                  <th>Durum</th>
                  <th className="adm-hide-sm">Tarih</th>
                </tr>
              </thead>
              <tbody>
                {recentLeads.map((lead) => {
                  const status = LEAD_STATUS[statusOf(lead)];
                  return (
                    <tr key={lead.id} className="is-clickable" onClick={() => openLead(lead.id)}>
                      <td>
                        <strong>{lead.name || "İsimsiz"}</strong>
                        <small>{lead.phone || lead.email || "—"}</small>
                      </td>
                      <td className="adm-hide-sm">{lead.vehicle || "—"}</td>
                      <td>
                        <span className={`adm-badge adm-badge--${status.tone}`}>{status.label}</span>
                      </td>
                      <td className="adm-hide-sm adm-nowrap">{formatDate(lead.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>

        <div className="adm-stack">
          <Card title="Yapılacaklar">
            {tasks.length === 0 ? (
              <p className="adm-muted">Bekleyen bir iş yok.</p>
            ) : (
              <ul className="adm-tasks">
                {tasks.map((task) => (
                  <li key={task.text}>
                    <button type="button" onClick={() => (task.settings ? openSettings(task.settings) : setActiveTab(task.tab))}>
                      <span className={`adm-dot adm-dot--${task.tone}`} />
                      {task.text}
                      <AdminIcon name="arrow" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="En çok sorulan araçlar">
            <Bars items={stats.vehicles} empty="Talep geldikçe dolar." />
          </Card>
          <Card title="En çok seçilen malzemeler">
            <Bars items={stats.materials} empty="Müşteri 3D koltukta malzeme seçtikçe dolar." />
          </Card>
        </div>
      </div>
    </>
  );
}
