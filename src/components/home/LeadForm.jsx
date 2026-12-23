"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import Icon from "@/components/Icon";
import { trackEvent } from "@/lib/analytics";
import { MAX_LEAD_PHOTOS, pickLeadPhotos, uploadLeadPhotos } from "@/lib/lead-photos";
import { onlyDigits } from "@/lib/site-config";
import { VEHICLE_BRANDS, VEHICLE_YEARS } from "@/lib/vehicle-brands";

export const EMPTY_LEAD_FORM = {
  name: "",
  phone: "",
  email: "",
  brand: "",
  model: "",
  year: "",
  message: "",
  privacyConsent: false,
};

function PhotoThumbs({ files, onRemove }) {
  const previews = useMemo(() => files.map((file) => ({ file, url: URL.createObjectURL(file) })), [files]);
  useEffect(() => () => previews.forEach((item) => URL.revokeObjectURL(item.url)), [previews]);

  return (
    <ul className="photo-thumbs">
      {previews.map((item, index) => (
        <li key={item.url}>
          <img src={item.url} alt={`Eklenen fotoğraf ${index + 1}`} width={72} height={72} />
          <button type="button" onClick={() => onRemove(index)} aria-label={`${index + 1}. fotoğrafı kaldır`}>
            <Icon name="close" size={14} />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** İşletmenin telefonuna bildirim gider. Başarısız olsa da talep kayıtlıdır; müşteriye yansıtılmaz. */
function notifyBusiness(id) {
  fetch("/api/talep-bildir", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id }),
    keepalive: true,
  }).catch(() => undefined);
}

/** Teklif formu: araç marka/model/yıl, isteğe bağlı fotoğraf (Storage), KVKK onayı → Firestore leads. */
export default function LeadForm({ form, setForm }) {
  const [photos, setPhotos] = useState([]);
  const [status, setStatus] = useState({ state: "idle", message: "" });

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setStatus((current) => (current.state === "error" ? { state: "idle", message: "" } : current));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (status.state === "sending") return;

    const vehicle = [form.brand, form.model, form.year].map((item) => String(item || "").trim()).filter(Boolean).join(" ");
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim().toLowerCase(),
      vehicle,
      message: form.message.trim(),
    };

    if (!payload.name || !payload.phone || !payload.message) {
      setStatus({ state: "error", message: "Ad soyad, telefon ve mesaj alanları zorunludur." });
      return;
    }
    if (onlyDigits(payload.phone).length < 10) {
      setStatus({ state: "error", message: "Lütfen geçerli bir telefon numarası girin." });
      return;
    }
    if (!form.privacyConsent) {
      setStatus({ state: "error", message: "Devam etmek için KVKK aydınlatma metnini onaylayın." });
      return;
    }

    setStatus({ state: "sending", message: photos.length ? "Fotoğraflar yükleniyor…" : "" });

    let photoUrls = [];
    let photoFailed = 0;
    if (photos.length) {
      const result = await uploadLeadPhotos(photos);
      photoUrls = result.urls;
      photoFailed = result.failed;
      setStatus({ state: "sending", message: "" });
    }

    const base = {
      ...payload,
      phoneDigits: onlyDigits(payload.phone),
      userId: auth.currentUser?.uid || "",
      source: "homepage_contact_form",
      status: "new",
      privacyConsent: true,
      privacyConsentAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const extra = {
      ...(form.brand.trim() ? { vehicleBrand: form.brand.trim() } : {}),
      ...(form.model.trim() ? { vehicleModel: form.model.trim() } : {}),
      ...(form.year ? { vehicleYear: form.year } : {}),
      ...(photoUrls.length ? { photoUrls } : {}),
    };

    try {
      let saved;
      try {
        saved = await addDoc(collection(db, "leads"), { ...base, ...extra });
      } catch (error) {
        // Kurallar yeni alanlara izin vermiyorsa eski şemayla tekrar dene; fotoğraf bağlantıları mesaja eklenir.
        if (error?.code !== "permission-denied" || !Object.keys(extra).length) throw error;
        const message = photoUrls.length ? `${base.message}\n\nFotoğraflar:\n${photoUrls.join("\n")}` : base.message;
        saved = await addDoc(collection(db, "leads"), { ...base, message });
      }
      notifyBusiness(saved.id);

      trackEvent("generate_lead", {
        contact_method: "contact_form",
        vehicle_provided: Boolean(vehicle),
        photo_count: photoUrls.length,
        page_path: "/",
      });
      setForm(EMPTY_LEAD_FORM);
      setPhotos([]);
      setStatus({
        state: "success",
        message: photoFailed
          ? "Talebiniz alındı. Fotoğraflar yüklenemedi; dilerseniz WhatsApp'tan gönderebilirsiniz. En kısa sürede dönüş yapacağız."
          : "Talebiniz alındı. En kısa sürede sizinle iletişime geçeceğiz.",
      });
    } catch {
      setStatus({
        state: "error",
        message: "Talep şu anda gönderilemedi. Lütfen telefon veya WhatsApp üzerinden bize ulaşın.",
      });
    }
  }

  const sending = status.state === "sending";

  return (
    <form className="form lead-form" onSubmit={handleSubmit} noValidate>
      <h3>Teklif formu</h3>
      <div className="form-grid">
        <label className="field">
          <span>Ad soyad *</span>
          <input value={form.name} onChange={(event) => updateField("name", event.target.value)} autoComplete="name" required />
        </label>
        <label className="field">
          <span>Telefon *</span>
          <input
            type="tel"
            inputMode="tel"
            value={form.phone}
            onChange={(event) => updateField("phone", event.target.value)}
            placeholder="05xx xxx xx xx"
            autoComplete="tel"
            required
          />
        </label>
        <label className="field field--full">
          <span>E-posta</span>
          <input
            type="email"
            value={form.email}
            onChange={(event) => updateField("email", event.target.value)}
            autoComplete="email"
          />
        </label>

        <div className="field-trio field--full">
          <label className="field">
            <span>Marka</span>
            <input
              list="akc-brands"
              value={form.brand}
              onChange={(event) => updateField("brand", event.target.value)}
              placeholder="Örn. Renault"
              autoComplete="off"
            />
            <datalist id="akc-brands">
              {VEHICLE_BRANDS.map((brand) => (
                <option key={brand} value={brand} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>Model</span>
            <input
              value={form.model}
              onChange={(event) => updateField("model", event.target.value)}
              placeholder="Örn. Clio"
              autoComplete="off"
            />
          </label>
          <label className="field">
            <span>Yıl</span>
            <select value={form.year} onChange={(event) => updateField("year", event.target.value)}>
              <option value="">Seçin</option>
              {VEHICLE_YEARS.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
              <option value="Daha eski">Daha eski</option>
            </select>
          </label>
        </div>

        <label className="field field--full">
          <span>Mesajınız *</span>
          <textarea
            rows={4}
            value={form.message}
            onChange={(event) => updateField("message", event.target.value)}
            placeholder="İstediğiniz malzeme, renk veya uygulama detayı"
            required
          />
        </label>

        <div className="field field--full">
          <span>Koltuk fotoğrafı (isteğe bağlı)</span>
          <label className={`photo-drop ${photos.length >= MAX_LEAD_PHOTOS ? "is-full" : ""}`}>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              multiple
              disabled={sending || photos.length >= MAX_LEAD_PHOTOS}
              onChange={(event) => {
                // Girdi aşağıda temizleniyor; canlı FileList boşalmadan önce kopyasını al.
                const files = Array.from(event.target.files || []);
                setPhotos((current) => pickLeadPhotos(files, current));
                event.target.value = "";
              }}
            />
            <Icon name="camera" size={20} />
            <span>
              {photos.length >= MAX_LEAD_PHOTOS
                ? `En fazla ${MAX_LEAD_PHOTOS} fotoğraf eklenebilir.`
                : `Fotoğraf ekleyin (en fazla ${MAX_LEAD_PHOTOS}). Fiyatı daha net verebiliriz.`}
            </span>
          </label>
          {photos.length ? (
            <PhotoThumbs files={photos} onRemove={(index) => setPhotos((current) => current.filter((_, i) => i !== index))} />
          ) : null}
        </div>
      </div>

      <label className="check">
        <input
          type="checkbox"
          checked={form.privacyConsent}
          onChange={(event) => updateField("privacyConsent", event.target.checked)}
        />
        <span>
          <Link href="/kvkk" target="_blank">
            KVKK Aydınlatma Metni
          </Link>{" "}
          kapsamında bilgilerimin teklif talebim için işlenmesini kabul ediyorum.
        </span>
      </label>

      <button className="btn btn-primary btn-block" type="submit" disabled={sending}>
        {sending ? status.message || "Gönderiliyor…" : "Teklif talebi gönder"}
      </button>

      {status.message && !sending ? (
        <p className={`form-status form-status--${status.state}`} role="status" aria-live="polite">
          {status.message}
        </p>
      ) : null}
    </form>
  );
}
