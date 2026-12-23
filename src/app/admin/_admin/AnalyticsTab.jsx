"use client";

import { useState } from "react";
import AdminIcon from "./AdminIcon";
import { Card, Field, PageHead, SaveBar, Toggle } from "./AdminUI";
import TrafficReport from "./TrafficReport";

const VIEWS = [
  ["report", "Ziyaret raporu"],
  ["setup", "SEO ve ölçüm ayarları"],
];

const FIELDS = [
  ["siteUrl", "Site adresi", "https://akcotokilif.com"],
  ["googleTagManagerId", "Google Tag Manager", "GTM-XXXXXXX"],
  ["googleAnalyticsId", "Google Analytics 4", "G-XXXXXXXXXX"],
  ["metaPixelId", "Meta Pixel", "123456789012345"],
  ["googleSiteVerification", "Search Console doğrulama kodu", ""],
  ["facebookDomainVerification", "Meta alan adı doğrulama kodu", ""],
];

export default function AnalyticsTab({ settingsDraft, setSettingsDraft, saveSettings, saving, settingsDirty, leads, products }) {
  const [view, setView] = useState("report");

  const tagReady = Boolean(settingsDraft.googleAnalyticsId || settingsDraft.googleTagManagerId);
  const checks = [
    ["Ölçüm etiketi (GA4 veya GTM) girildi", tagReady],
    ["Search Console doğrulaması girildi", Boolean(settingsDraft.googleSiteVerification)],
    ["Site adresi https ile tanımlı", /^https:\/\//.test(settingsDraft.siteUrl || "")],
    ["Ölçüm açık", settingsDraft.trackingEnabled !== false],
    ["Çerez izni ölçüme bağlı", true],
    ["Yönetim sayfaları arama motorlarına kapalı", true],
  ];

  const set = (key) => (event) => {
    const value = event.target.value;
    setSettingsDraft((draft) => ({ ...draft, [key]: value }));
  };

  return (
    <>
      <PageHead
        title="Analitik"
        description="Siteye kim geldi, neye baktı, kaçı size ulaştı."
        actions={
          <div className="adm-segment" role="group" aria-label="Bölüm">
            {VIEWS.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={view === key} className={view === key ? "is-active" : ""} onClick={() => setView(key)}>
                {label}
              </button>
            ))}
          </div>
        }
      />

      {view === "report" ? (
        <TrafficReport leads={leads} products={products} />
      ) : (
        <>
      <div className="adm-grid adm-grid--main">
        <Card title="Ölçüm entegrasyonları" description="Çift sayımı önlemek için GA4'ü ya doğrudan ya da GTM üzerinden kullanın.">
          <div className="adm-form">
            {FIELDS.map(([key, label, placeholder]) => (
              <Field key={key} label={label}>
                <input className="adm-input" value={settingsDraft[key] || ""} placeholder={placeholder} onChange={set(key)} />
              </Field>
            ))}
            <div className="adm-field--wide adm-toggles">
              <Toggle
                checked={settingsDraft.trackingEnabled !== false}
                onChange={(value) => setSettingsDraft((draft) => ({ ...draft, trackingEnabled: value }))}
                label="Ölçüm açık"
              />
              <Toggle
                checked={settingsDraft.trackLocalhost === true}
                onChange={(value) => setSettingsDraft((draft) => ({ ...draft, trackLocalhost: value }))}
                label="Yerel geliştirmeyi de ölç"
              />
            </div>
          </div>
        </Card>

        <div className="adm-stack">
          <Card title="Kontrol listesi">
            <ul className="adm-checklist">
              {checks.map(([label, ok]) => (
                <li key={label} className={ok ? "is-ok" : ""}>
                  <span>{ok ? <AdminIcon name="check" size={14} /> : null}</span>
                  {label}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <SaveBar dirty={settingsDirty} saving={saving} onSave={() => saveSettings()} label="Ayarları kaydet" />
        </>
      )}
    </>
  );
}
