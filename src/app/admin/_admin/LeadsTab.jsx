"use client";

import { useMemo, useState } from "react";
import AdminIcon from "./AdminIcon";
import { Card, Empty, PageHead } from "./AdminUI";
import { formatDate } from "./admin.helpers";
import LeadBoard from "./LeadBoard";
import LeadCalendar from "./LeadCalendar";
import { formatMoney, isOpenLead, LEAD_STATUS, leadMessages, leadsToCsv, statusOf, waLink, waNumber } from "./lead-model";

const VIEWS = [
  ["list", "Liste", "inbox"],
  ["board", "Pano", "grid"],
  ["calendar", "Takvim", "calendar"],
];
const FILTERS = [["open", "Açık"], ...Object.entries(LEAD_STATUS).map(([key, item]) => [key, item.label]), ["all", "Tümü"]];

export default function LeadsTab({ leads, saveLead, openLead }) {
  const [view, setView] = useState("list");
  const [filter, setFilter] = useState("open");
  const [search, setSearch] = useState("");

  const found = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr");
    if (!q) return leads;
    return leads.filter((lead) =>
      [lead.name, lead.phone, lead.email, lead.vehicle, lead.message, lead.adminNote].join(" ").toLocaleLowerCase("tr").includes(q)
    );
  }, [leads, search]);
  const filtered = found.filter((lead) => filter === "all" || (filter === "open" ? isOpenLead(lead) : statusOf(lead) === filter));

  function download() {
    const url = URL.createObjectURL(new Blob([leadsToCsv(view === "list" ? filtered : found)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `akc-talepler-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <PageHead
        title="Müşteri talepleri"
        description="Son 200 talep. Bir talebe tıklayınca fiyat, randevu ve not girebilirsiniz."
        actions={
          <>
            <div className="adm-segment" role="group" aria-label="Görünüm">
              {VIEWS.map(([key, label, icon]) => (
                <button key={key} type="button" aria-pressed={view === key} className={view === key ? "is-active" : ""} onClick={() => setView(key)}>
                  <AdminIcon name={icon} size={15} /> {label}
                </button>
              ))}
            </div>
            <button type="button" className="adm-btn adm-btn--secondary" onClick={download} disabled={!leads.length}>
              <AdminIcon name="download" size={16} /> Excel’e aktar
            </button>
          </>
        }
      />

      <Card flush>
        <div className="adm-toolbar">
          {view === "list" ? (
            <div className="adm-segment adm-segment--scroll" role="tablist">
              {FILTERS.map(([key, label]) => (
                <button key={key} type="button" role="tab" aria-selected={filter === key} className={filter === key ? "is-active" : ""} onClick={() => setFilter(key)}>
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <span className="adm-muted">{view === "board" ? "Kartı tutup sütuna bırakın." : "Randevusu girilen talepler."}</span>
          )}
          <div className="adm-search">
            <AdminIcon name="search" size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="İsim, telefon, araç ara" aria-label="Taleplerde ara" />
          </div>
        </div>

        {view === "board" ? <LeadBoard leads={found} openLead={openLead} saveLead={saveLead} /> : null}
        {view === "calendar" ? <LeadCalendar leads={found} openLead={openLead} /> : null}
        {view === "list" && filtered.length === 0 ? <Empty title="Talep bulunamadı" text="Seçili filtreye uygun talep yok." /> : null}
        {view === "list" && filtered.length ? (
          <ul className="adm-leads">
            {filtered.map((lead) => {
              const status = LEAD_STATUS[statusOf(lead)];
              return (
                <li key={lead.id}>
                  <div className="adm-lead-main">
                    <div className="adm-lead-top">
                      <button type="button" className="adm-lead-open" onClick={() => openLead(lead.id)}>
                        {lead.name || "İsimsiz müşteri"}
                      </button>
                      <span className={`adm-badge adm-badge--${status.tone}`}>{status.label}</span>
                      {lead.quoteAmount ? <span className="adm-badge adm-badge--neutral">{formatMoney(lead.quoteAmount)}</span> : null}
                      {lead.photoUrls?.length ? <span className="adm-badge adm-badge--neutral">{lead.photoUrls.length} fotoğraf</span> : null}
                      <small>{formatDate(lead.createdAt)}</small>
                    </div>
                    {lead.vehicle ? <p className="adm-lead-vehicle">{lead.vehicle}</p> : null}
                    <p className="adm-lead-message">{lead.message || "Mesaj yok."}</p>
                    {lead.adminNote ? <p className="adm-lead-note">Not: {lead.adminNote}</p> : null}
                    <div className="adm-lead-contact">
                      {lead.phone ? (
                        <>
                          <a href={`tel:+${waNumber(lead.phone)}`}>
                            <AdminIcon name="phone" size={15} /> {lead.phone}
                          </a>
                          <a href={waLink(lead.phone, leadMessages(lead)[0].text)} target="_blank" rel="noreferrer">
                            <AdminIcon name="message" size={15} /> WhatsApp
                          </a>
                        </>
                      ) : null}
                      {lead.email ? (
                        <a href={`mailto:${lead.email}`}>
                          <AdminIcon name="mail" size={15} /> {lead.email}
                        </a>
                      ) : null}
                    </div>
                  </div>
                  <div className="adm-lead-actions">
                    <select
                      className="adm-input adm-input--sm"
                      value={statusOf(lead)}
                      onChange={(event) => saveLead(lead.id, { status: event.target.value }, "Talep durumu güncellendi.")}
                      aria-label="Talep durumu"
                    >
                      {Object.entries(LEAD_STATUS).map(([key, item]) => (
                        <option key={key} value={key}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                    <button type="button" className="adm-icon-btn" onClick={() => openLead(lead.id)} aria-label="Talebi aç" title="Aç">
                      <AdminIcon name="edit" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </Card>
    </>
  );
}
