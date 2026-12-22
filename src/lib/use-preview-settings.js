"use client";

import { useEffect, useState } from "react";
import { applyTheme } from "@/components/ThemeProvider";
import { mergeSiteSettings } from "@/lib/site-config";
import { resolveTheme } from "@/lib/theme";

export const PREVIEW_MESSAGE = "akc-onizleme";

/** Yönetim panelindeki çerçeveden gelen taslak ayarlar. Normal ziyarette her zaman null. */
export function usePreviewSettings() {
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (window.self === window.top || !new URLSearchParams(window.location.search).has("onizleme")) return undefined;
    document.documentElement.dataset.onizleme = "1";
    const onMessage = (event) => {
      if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.type !== PREVIEW_MESSAGE) return;
      if (event.data.settings) {
        setDraft(mergeSiteSettings(event.data.settings));
        applyTheme(resolveTheme(event.data.settings));
      }
      const name = event.data.section;
      if (typeof name === "string" && /^[a-z-]+$/.test(name)) {
        const block = document.querySelector(`[data-bolum="${name}"]`)?.firstElementChild || document.getElementById(name);
        // scrollIntoView üstteki paneli de kaydırır; yalnız çerçeve kaysın.
        if (block) {
          const margin = parseFloat(getComputedStyle(block).scrollMarginTop) || 0;
          window.scrollTo({ top: name === "top" ? 0 : window.scrollY + block.getBoundingClientRect().top - Math.max(margin, 76), behavior: "instant" });
        }
      }
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: PREVIEW_MESSAGE, ready: true }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return draft;
}
