"use client";

import { useState } from "react";
import AdminIcon from "./AdminIcon";
import { formatDay, formatMoney, formatTime, LEAD_STATUS, statusOf, toDate, waitText } from "./lead-model";

const COLUMNS = ["new", "contacted", "quoted", "scheduled", "done"];
const DONE_LIMIT = 15;

/** Sürükle-bırak pano. Dokunmatikte aynı iş kartın üstündeki durum listesiyle yapılır. */
export default function LeadBoard({ leads, openLead, saveLead }) {
  const [over, setOver] = useState("");
  const move = (id, status) => {
    const lead = leads.find((item) => item.id === id);
    if (lead && statusOf(lead) !== status) saveLead(id, { status }, `${lead.name || "Talep"}: ${LEAD_STATUS[status].label}`);
  };

  return (
    <div className="adm-board">
      {COLUMNS.map((status) => {
        const all = leads.filter((lead) => statusOf(lead) === status);
        const items = status === "done" ? all.slice(0, DONE_LIMIT) : all;
        const total = all.reduce((sum, lead) => sum + (Number(lead.quoteAmount) || 0), 0);
        return (
          <section
            key={status}
            className={`adm-column ${over === status ? "is-over" : ""}`}
            aria-label={LEAD_STATUS[status].label}
            onDragOver={(event) => {
              event.preventDefault();
              setOver(status);
            }}
            onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget) && setOver("")}
            onDrop={(event) => {
              event.preventDefault();
              setOver("");
              move(event.dataTransfer.getData("text/plain"), status);
            }}
          >
            <header>
              <strong>{LEAD_STATUS[status].label}</strong>
              <span>{all.length}</span>
              {total ? <em>{formatMoney(total)}</em> : null}
            </header>
            {items.map((lead) => {
              const date = toDate(lead.appointmentAt);
              return (
                <article
                  key={lead.id}
                  className="adm-lead-card"
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/plain", lead.id);
                    event.dataTransfer.effectAllowed = "move";
                  }}
                >
                  <button type="button" className="adm-lead-card-open" onClick={() => openLead(lead.id)}>
                    <strong>{lead.name || "İsimsiz"}</strong>
                    <span>{lead.vehicle || "Araç belirtilmedi"}</span>
                  </button>
                  <p>
                    {status === "new" ? <small>{waitText(lead.createdAt)} önce</small> : null}
                    {lead.quoteAmount ? <small>{formatMoney(lead.quoteAmount)}</small> : null}
                    {date && status === "scheduled" ? (
                      <small>
                        <AdminIcon name="calendar" size={13} /> {formatDay(date)}, {formatTime(date)}
                      </small>
                    ) : null}
                  </p>
                  <select className="adm-input adm-input--sm" value={status} aria-label={`${lead.name || "Talep"} durumu`} onChange={(event) => move(lead.id, event.target.value)}>
                    {Object.entries(LEAD_STATUS).map(([key, item]) => (
                      <option key={key} value={key}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </article>
              );
            })}
            {items.length === 0 ? <p className="adm-column-empty">Boş</p> : null}
            {all.length > items.length ? <p className="adm-column-empty">{all.length - items.length} eski iş daha, listede</p> : null}
          </section>
        );
      })}
    </div>
  );
}
