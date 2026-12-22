"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import AdminIcon from "./AdminIcon";
import { Field } from "./AdminUI";
import { formatDate } from "./admin.helpers";
import { LEAD_STATUS, leadMessages, statusOf, toLocalInput, waLink, waNumber } from "./lead-model";

/** Talep ayrıntısı: durum, teklif tutarı, randevu, iş notu ve hazır WhatsApp mesajları. */
export default function LeadDrawer({ lead, onClose, saveLead, removeLead }) {
  const dialogRef = useRef(null);
  const [form, setForm] = useState(() => ({
    status: statusOf(lead),
    quoteAmount: lead.quoteAmount ?? "",
    appointmentAt: toLocalInput(lead.appointmentAt),
    adminNote: lead.adminNote || "",
  }));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const set = (key, value) => {
    setDirty(true);
    setForm((current) => {
      const next = { ...current, [key]: value };
      // Tutar ya da randevu girilince durum da ilerler; elle geri alınabilir.
      if (key === "quoteAmount" && value && ["new", "contacted"].includes(current.status)) next.status = "quoted";
      if (key === "appointmentAt" && value && ["new", "contacted", "quoted"].includes(current.status)) next.status = "scheduled";
      return next;
    });
  };

  const amount = Number(String(form.quoteAmount).replace(",", "."));
  const values = {
    status: form.status,
    quoteAmount: form.quoteAmount === "" || !Number.isFinite(amount) || amount < 0 ? null : amount,
    appointmentAt: form.appointmentAt ? new Date(form.appointmentAt) : null,
    adminNote: form.adminNote.trim(),
  };

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    const ok = await saveLead(lead.id, values, "Talep kaydedildi.");
    setSaving(false);
    if (ok) setDirty(false);
  }

  function close() {
    if (dirty && !window.confirm("Kaydedilmemiş değişiklikler var. Kapatılsın mı?")) return;
    onClose();
  }

  const photos = (Array.isArray(lead.photoUrls) ? lead.photoUrls : []).filter((url) => typeof url === "string" && url.startsWith("https://"));

  return (
    <dialog
      ref={dialogRef}
      className="adm-drawer"
      aria-labelledby="lead-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => event.target === event.currentTarget && close()}
    >
      <form className="adm-drawer-inner" onSubmit={save}>
        <header className="adm-drawer-head">
          <div>
            <h3 id="lead-title">{lead.name || "İsimsiz müşteri"}</h3>
            <p>
              {lead.vehicle || "Araç belirtilmedi"} · {formatDate(lead.createdAt)}
            </p>
          </div>
          <button type="button" className="adm-icon-btn" onClick={close} aria-label="Kapat">
            <AdminIcon name="close" />
          </button>
        </header>

        <div className="adm-drawer-body">
          <div className="adm-row">
            {lead.phone ? (
              <a className="adm-btn adm-btn--secondary" href={`tel:+${waNumber(lead.phone)}`}>
                <AdminIcon name="phone" size={16} /> {lead.phone}
              </a>
            ) : null}
            {lead.email ? (
              <a className="adm-btn adm-btn--secondary" href={`mailto:${lead.email}`}>
                <AdminIcon name="mail" size={16} /> E-posta
              </a>
            ) : null}
          </div>

          <p className="adm-drawer-message">{lead.message || "Mesaj yazılmamış."}</p>

          {photos.length ? (
            <ul className="adm-lead-photos" aria-label="Müşterinin gönderdiği fotoğraflar">
              {photos.map((url, index) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer">
                    <img src={url} alt={`Talep fotoğrafı ${index + 1}`} loading="lazy" width={96} height={72} />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}

          <fieldset className="adm-steps">
            <legend className="adm-label">Durum</legend>
            {Object.entries(LEAD_STATUS).map(([key, item]) => (
              <label key={key} className={form.status === key ? "is-active" : ""}>
                <input type="radio" name="status" value={key} checked={form.status === key} onChange={() => set("status", key)} />
                {item.label}
              </label>
            ))}
          </fieldset>

          <div className="adm-form">
            <Field label="Verilen fiyat (TL)">
              <input
                className="adm-input"
                inputMode="decimal"
                value={form.quoteAmount}
                onChange={(event) => set("quoteAmount", event.target.value.replace(/[^\d.,]/g, ""))}
                placeholder="Örn. 6500"
              />
            </Field>
            <Field label="Randevu">
              <input
                className="adm-input"
                type="datetime-local"
                value={form.appointmentAt}
                onChange={(event) => set("appointmentAt", event.target.value)}
              />
            </Field>
            <Field label="İş notu" hint="Panelde görünür. Gizli kalması gereken bilgi yazmayın." wide>
              <textarea className="adm-input" rows={4} value={form.adminNote} onChange={(event) => set("adminNote", event.target.value)} />
            </Field>
          </div>

          {lead.phone ? (
            <div>
              <span className="adm-label">Hazır WhatsApp mesajları</span>
              <ul className="adm-templates">
                {leadMessages({ ...lead, ...values }).map((item) => (
                  <li key={item.key}>
                    <a href={waLink(lead.phone, item.text)} target="_blank" rel="noreferrer">
                      <strong>
                        <AdminIcon name="message" size={15} /> {item.label}
                      </strong>
                      <span>{item.text}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <footer className="adm-drawer-foot">
          <button type="button" className="adm-btn adm-btn--ghost" onClick={() => removeLead(lead)}>
            <AdminIcon name="trash" size={16} /> Sil
          </button>
          <button type="submit" className="adm-btn adm-btn--primary" disabled={!dirty || saving}>
            {saving ? "Kaydediliyor…" : "Kaydet"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
