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
      try {
        const note = new Notification("Yeni teklif talebi", { body: text, icon: "/images/akc-logo-square.webp", tag: fresh[0].id });
        note.onclick = () => {
          window.focus();
          openLead(fresh[0].id);
          note.close();
        };
      } catch {
        // Bazı telefon tarayıcıları sayfadan bildirim açmaya izin vermez; uyarı kutusu yeterli.
      }
    }
  }, [leads, ready, showToast, openLead]);

  useEffect(() => {
    document.title = newCount ? `(${newCount}) ${TITLE}` : TITLE;
  }, [newCount]);

  return {
    permission,
    enable: async () => setPermission(await Notification.requestPermission()),
  };
}
