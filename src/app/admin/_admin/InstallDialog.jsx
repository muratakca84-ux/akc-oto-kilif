"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import AdminIcon from "./AdminIcon";
import { detectDevice, isInAppBrowser } from "./use-install";

const DEVICES = [
  ["ios", "iPhone"],
  ["android", "Android"],
  ["desktop", "Bilgisayar"],
];

const STEPS = {
  ios: [
    ["share", "Paylaş düğmesine dokunun", "Safari'nin araç çubuğunda. Göremezseniz üç nokta menüsüne bakın."],
    ["plusbox", "“Ana Ekrana Ekle”yi seçin", "Listede yoksa aşağı kaydırın."],
    ["check", "“Ekle”ye dokunun", "“Web Uygulaması olarak aç” seçeneği varsa açık kalsın."],
  ],
  android: [
    ["dots", "Chrome'da üç noktaya dokunun", "Sağ üst köşede."],
    ["plusbox", "“Ana ekrana ekle”yi seçin", "Bazı telefonlarda “Uygulamayı yükle” yazar."],
    ["check", "“Yükle”ye dokunun", "Simge birkaç saniyede ana ekrana gelir."],
  ],
  desktop: [
    ["screen", "Chrome veya Edge: adres çubuğundaki yükle simgesi", "Adresin sağ ucunda."],
    ["share", "Mac'te Safari: Dosya › Dock'a Ekle", "Panel kendi penceresinde açılır."],
  ],
};

/** Ana ekrana ekleme penceresi. Uygulamanın içindeyken bildirim durumunu gösterir. */
export default function InstallDialog({ install, alerts, onClose }) {
  const ref = useRef(null);
  const [own] = useState(detectDevice);
  const [device, setDevice] = useState(own);
  const [inApp] = useState(isInAppBrowser);
  const added = install.state === "app" || install.state === "installed";

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog ref={ref} className="adm-install" aria-labelledby="kur-baslik" onClose={onClose} onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="adm-install-scene" aria-hidden="true">
        <div className="adm-install-phone">
          {Array.from({ length: 7 }, (_, index) => (
            <i key={index} />
          ))}
          <span>
            <Image src="/images/panel/simge-192.png" alt="" width={64} height={64} unoptimized />
            <b>3</b>
            <small>AKC Panel</small>
          </span>
        </div>
      </div>

      <div className="adm-install-body">
        <button type="button" className="adm-icon-btn adm-install-close" onClick={onClose} aria-label="Kapat">
          <AdminIcon name="close" />
        </button>
        <h2 id="kur-baslik">{added ? "Panel ana ekranınızda" : "Paneli ana ekrana ekleyin"}</h2>

        {added ? (
          <>
            <p>{install.state === "app" ? "Şu an uygulamanın içindesiniz." : "AKC Panel yüklendi. Artık simgesinden açabilirsiniz."}</p>
            <NotificationRow alerts={alerts} />
          </>
        ) : (
          <>
            <p>Tarayıcı çubuğu olmadan tam ekran açılır, girişiniz açık kalır.</p>
            {inApp ? <p className="adm-install-warn">Bu tarayıcı ana ekrana ekleyemiyor. Sayfayı Safari veya Chrome ile açın.</p> : null}
            <div className="adm-segment" role="group" aria-label="Cihaz">
              {DEVICES.map(([key, label]) => (
                <button key={key} type="button" aria-pressed={device === key} className={device === key ? "is-active" : ""} onClick={() => setDevice(key)}>
                  {label}
                </button>
              ))}
            </div>

            {install.state === "ready" && device === own ? (
              <button type="button" className="adm-btn adm-btn--primary adm-install-go" onClick={install.install}>
                <AdminIcon name="download" /> {own === "desktop" ? "Bilgisayara yükle" : "Ana ekrana ekle"}
              </button>
            ) : (
              <div className="adm-install-how">
                <ol key={device}>
                  {STEPS[device].map(([icon, title, note]) => (
                    <li key={title}>
                      <AdminIcon name={icon} size={20} />
                      <span>
                        <strong>{title}</strong>
                        <small>{note}</small>
                      </span>
                    </li>
                  ))}
                </ol>
                {own === "desktop" && device !== "desktop" ? (
                  <figure>
                    <Image src="/images/panel/panel-qr.svg" alt="akcotokilif.com/admin karekodu" width={132} height={132} unoptimized />
                    <figcaption>Telefonun kamerasıyla okutun</figcaption>
                  </figure>
                ) : null}
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}

function NotificationRow({ alerts }) {
  const { permission } = alerts;
  if (permission === "unsupported") return null;
  return (
    <div className="adm-install-note">
      <AdminIcon name="bell" size={20} />
      <span>
        <strong>{permission === "granted" ? "Bildirimler açık" : permission === "denied" ? "Bildirimler kapalı" : "Yeni talep bildirimi"}</strong>
        <small>
          {permission === "denied"
            ? "Telefonun Ayarlar › Bildirimler bölümünden AKC Panel'e izin verin."
            : "Panel açıkken yeni talep gelince haber verir, simgede bekleyen talep sayısını gösterir."}
        </small>
      </span>
      {permission === "default" ? (
        <button type="button" className="adm-btn adm-btn--primary" onClick={alerts.enable}>
          Aç
        </button>
      ) : null}
    </div>
  );
}
