"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getAnalyticsConsent, trackEvent } from "@/lib/analytics";
import { isSkipped, recordVisit } from "@/lib/visit-recorder";

const TRACK_LOCALHOST = process.env.NEXT_PUBLIC_TRACK_LOCALHOST === "true";
const PRIVATE_PATH = /^\/(admin|login|register|profil|onizleme)(\/|$)/;
const PING_MS = 30000;

function canRecord() {
  if (getAnalyticsConsent() !== "granted" || isSkipped()) return false;
  if (window.self !== window.top) return false; // panel önizlemesi ziyaret sayılmaz
  if (PRIVATE_PATH.test(window.location.pathname)) return false;
  return TRACK_LOCALHOST || !["localhost", "127.0.0.1", "0.0.0.0"].includes(window.location.hostname);
}

/** Site olayının paneldeki karşılığı: [tür, etiket]. */
function toVisit({ eventName, parameters }) {
  if (eventName === "generate_lead") return parameters.contact_method === "contact_form" ? ["form"] : ["contact", parameters.contact_method];
  if (eventName === "vehicle_find") return ["vehicle", parameters.vehicle];
  if (eventName === "material_pick") return ["material", [parameters.material, parameters.color].filter(Boolean).join(", ")];
  return null;
}

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const [consent, setConsent] = useState("pending");

  useEffect(() => {
    queueMicrotask(() => setConsent(getAnalyticsConsent()));
    const handleConsent = (event) => setConsent(event.detail || getAnalyticsConsent());
    window.addEventListener("akc-consent-updated", handleConsent);
    return () => window.removeEventListener("akc-consent-updated", handleConsent);
  }, []);

  useEffect(() => {
    if (consent === "granted" && canRecord()) recordVisit("pageview");
  }, [pathname, consent]);

  useEffect(() => {
    if (consent !== "granted") return undefined;
    const ping = () => document.visibilityState === "visible" && canRecord() && recordVisit("ping");
    const leave = () => canRecord() && recordVisit("leave");
    const onEvent = (event) => {
      const visit = toVisit(event.detail);
      if (visit && canRecord()) recordVisit(...visit);
    };
    const timer = setInterval(ping, PING_MS);
    document.addEventListener("visibilitychange", ping);
    window.addEventListener("pagehide", leave);
    window.addEventListener("akc-event", onEvent);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("akc-event", onEvent);
    };
  }, [consent]);

  useEffect(() => {
    function handleClick(event) {
      const link = event.target.closest("a[href]");
      if (!link || getAnalyticsConsent() !== "granted") return;

      const href = link.getAttribute("href") || "";
      const label = String(link.textContent || "").slice(0, 120).trim();
      let eventName = "select_content";
      let contactMethod = "internal_link";

      if (href.includes("wa.me")) {
        eventName = "generate_lead";
        contactMethod = "whatsapp";
      } else if (href.startsWith("tel:")) {
        eventName = "generate_lead";
        contactMethod = "phone";
      } else if (href.startsWith("mailto:")) {
        eventName = "generate_lead";
        contactMethod = "email";
      } else if (href === "/urunler") {
        eventName = "view_item_list";
        contactMethod = "products";
      }

      trackEvent(eventName, {
        contact_method: contactMethod,
        link_url: href,
        link_text: label,
        page_path: window.location.pathname,
      });
    }

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}
