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

/** Ana ekrana ekleme penceresi. Bildirim ayarı da buradadır. */
export default function InstallDialog({ install, push, onClose }) {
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
        <NotificationRow push={push} />
      </div>
    </dialog>
  );
}

const PUSH_TEXT = {
  install: ["Yeni talep bildirimi", "iPhone'da önce paneli ana ekrana ekleyin, bildirimi uygulamanın içinden açın."],
  denied: ["Bildirimlere izin verilmemiş", "Telefonda Ayarlar › Bildirimler, bilgisayarda adres çubuğundaki site ayarlarından izin verin."],
  off: ["Yeni talep bildirimi", "Uygulama kapalıyken de haber verir."],
  working: ["Bildirimler açılıyor…", "Birkaç saniye sürebilir."],
  on: ["Bildirimler açık", "Uygulama kapalıyken de yeni talep gelince haber verir."],
  failed: ["Bildirim açılamadı", "İnternet bağlantınızı kontrol edip yeniden deneyin."],
};

function NotificationRow({ push }) {
  const text = PUSH_TEXT[push.state];
  if (!text) return null;
  const canEnable = push.state === "off" || push.state === "failed";
  return (
    <div className={`adm-install-note is-${push.state}`} role="status">
      <AdminIcon name="bell" size={20} />
      <span>
        <strong>{text[0]}</strong>
        <small>{text[1]}</small>
      </span>
      {canEnable ? (
        <button type="button" className="adm-btn adm-btn--primary" onClick={push.enable}>
          {push.state === "failed" ? "Yeniden dene" : "Bildirimi aç"}
        </button>
      ) : null}
      {push.state === "on" ? (
        <span className="adm-install-note-actions">
          <button type="button" className="adm-btn adm-btn--secondary" onClick={push.enable}>
            Deneme gönder
          </button>
          <button type="button" className="adm-btn adm-btn--ghost" onClick={push.disable}>
            Kapat
          </button>
        </span>
      ) : null}
    </div>
  );
}
