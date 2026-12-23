export function trackEvent(eventName, parameters = {}) {
  if (typeof window === "undefined") return;

  const payload = {
    event: eventName,
    ...parameters,
  };

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);

  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, parameters);
  }

  // Panel analitiği (AnalyticsTracker dinler, yalnız izin varsa kaydeder).
  window.dispatchEvent(new CustomEvent("akc-event", { detail: { eventName, parameters } }));
}

export function getAnalyticsConsent() {
  if (typeof window === "undefined") return "pending";
  try {
    return window.localStorage.getItem("akc-analytics-consent") || "pending";
  } catch {
    return "pending";
  }
}
