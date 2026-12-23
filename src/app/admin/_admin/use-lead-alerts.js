"use client";

import { useEffect, useRef, useState } from "react";

const TITLE = "AKC Admin Panel";

/** Panel açıkken gelen yeni talep: uyarı kutusu, sekme başlığında sayı ve izin verildiyse tarayıcı bildirimi. */
export function useLeadAlerts({ leads, ready, newCount, showToast, openLead }) {
  const known = useRef(null);
  const [permission, setPermission] = useState(() => (typeof Notification === "undefined" ? "unsupported" : Notification.permission));

  useEffect(() => {
    if (!ready) return;
    const before = known.current;
    known.current = new Set([...(before || []), ...leads.map((lead) => lead.id)]);
    if (!before) return;
    const fresh = leads.filter((lead) => !before.has(lead.id) && (!lead.status || lead.status === "new"));
    if (!fresh.length) return;
    const text = [fresh[0].name || "Yeni müşteri", fresh[0].vehicle].filter(Boolean).join(", ");
    showToast(fresh.length > 1 ? `${fresh.length} yeni talep geldi.` : `Yeni talep: ${text}`);
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      const options = { body: text, icon: "/images/panel/simge-192.png", badge: "/images/panel/rozet-96.png", tag: fresh[0].id, data: { leadId: fresh[0].id } };
      navigator.serviceWorker?.getRegistration("/admin").then((worker) => {
        // Telefonlar bildirimi yalnız servis çalışanından kabul eder; tıklama panel-sw.js'de.
        if (worker?.active) return worker.showNotification("Yeni teklif talebi", options);
        const note = new Notification("Yeni teklif talebi", options);
        note.onclick = () => {
          window.focus();
          openLead(fresh[0].id);
          note.close();
        };
        return undefined;
      }).catch(() => undefined);
    }
  }, [leads, ready, showToast, openLead]);

  useEffect(() => {
    document.title = newCount ? `(${newCount}) ${TITLE}` : TITLE;
    // Ana ekran simgesindeki sayı.
    if (ready) navigator.setAppBadge?.(newCount).catch(() => undefined);
  }, [newCount, ready]);

  useEffect(() => {
    const onMessage = (event) => {
      if (event.data?.type === "talep" && event.data.leadId) openLead(event.data.leadId);
    };
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => navigator.serviceWorker?.removeEventListener("message", onMessage);
  }, [openLead]);

  return {
    permission,
    enable: async () => setPermission(await Notification.requestPermission()),
  };
}
