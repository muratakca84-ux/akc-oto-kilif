"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "@/components/Icon";
import { trackEvent } from "@/lib/analytics";
import { VEHICLE_BRANDS, VEHICLE_YEARS } from "@/lib/vehicle-brands";

/**
 * Aracını bul: marka, model, yıl → o aracın sayfası, hazır WhatsApp mesajı ve doldurulmuş teklif formu.
 * vehicles: sitede sayfası olan markalar ve modeller (sunucudan sade liste).
 */
export default function VehicleFinder({ vehicles, contact, onPick }) {
  const [brandName, setBrandName] = useState("");
  const [modelName, setModelName] = useState("");
  const [year, setYear] = useState("");

  const brand = vehicles.find((item) => item.name === brandName);
  const model = brand?.models.find((item) => item.name === modelName);
  const others = VEHICLE_BRANDS.filter((name) => !vehicles.some((item) => item.name === name));
  const label = [brandName, modelName, year].map((item) => item.trim()).filter(Boolean).join(" ");
  const ready = Boolean(brandName && modelName.trim());

  function toForm() {
    trackEvent("vehicle_find", { vehicle: label });
    onPick({ brand: brandName, model: modelName.trim(), year });
  }

  return (
    <div className="finder" role="group" aria-labelledby="finder-title">
      <p className="finder-title" id="finder-title">
        <Icon name="car" size={22} /> Aracınızı seçin
      </p>
      <label className="finder-field">
        <span>Marka</span>
        <select
          value={brandName}
          onChange={(event) => {
            setBrandName(event.target.value);
            setModelName("");
          }}
        >
          <option value="">Seçin</option>
          {vehicles.map((item) => (
            <option key={item.slug}>{item.name}</option>
          ))}
          <optgroup label="Diğer markalar">
            {others.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </optgroup>
        </select>
      </label>
      <label className="finder-field">
        <span>Model</span>
        {brandName && !brand ? (
          <input value={modelName} onChange={(event) => setModelName(event.target.value)} placeholder="Yazın" autoComplete="off" />
        ) : (
          <select value={modelName} onChange={(event) => setModelName(event.target.value)} disabled={!brand}>
            <option value="">{brand ? "Seçin" : "Önce marka"}</option>
            {brand?.models.map((item) => (
              <option key={item.slug}>{item.name}</option>
            ))}
            {brand ? <option value="Diğer model">Diğer model</option> : null}
          </select>
        )}
      </label>
      <label className="finder-field finder-field--year">
        <span>Yıl</span>
        <select value={year} onChange={(event) => setYear(event.target.value)}>
          <option value="">Seçin</option>
          {VEHICLE_YEARS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      <a className={`btn btn-primary finder-go ${ready ? "" : "is-waiting"}`} href="#iletisim" onClick={toForm}>
        {ready ? "Bu araca teklif alın" : "Teklif alın"} <Icon name="arrow" size={18} />
      </a>

      <div className="finder-result" aria-live="polite">
        {ready ? (
          <p>
            <strong>{label}</strong>
            {model?.bodyTypes ? <span>{model.bodyTypes}</span> : null}
            {model?.products ? <span>{model.products} hazır model</span> : null}
            {model ? <Link href={`/arac/${brand.slug}/${model.slug}`}>Koltuk notlarını okuyun</Link> : null}
            <a href={contact.whatsappHref(`Merhaba, ${label} için koltuk kılıfı fiyatı almak istiyorum.`)} target="_blank" rel="noreferrer">
              WhatsApp’tan sorun
            </a>
          </p>
        ) : null}
      </div>
    </div>
  );
}
