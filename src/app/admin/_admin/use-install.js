"use client";

import { useEffect, useSyncExternalStore } from "react";
import { isInstalledApp } from "@/lib/installed-app";

// Tarayıcı "yüklenebilir" olayını panel açılmadan önce de gönderebilir; bu yüzden modül yüklenince dinlenir.
let prompt = null;
let installed = false;
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    prompt = event;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    prompt = null;
    installed = true;
    notify();
  });
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function snapshot() {
  if (isInstalledApp()) return "app";
  if (installed) return "installed";
  return prompt ? "ready" : "manual";
}

export function detectDevice() {
  const agent = navigator.userAgent;
  if (/iPhone|iPod|iPad/.test(agent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(agent)) return "android";
  return "desktop";
}

/** Instagram, Facebook gibi uygulamaların içindeki tarayıcı ana ekrana ekleyemez. */
export const isInAppBrowser = () => /Instagram|FBAN|FBAV|Line\/|TikTok|musical_ly/i.test(navigator.userAgent);

/** state: app (uygulama içinde) | installed (az önce yüklendi) | ready (tek dokunuşla yüklenir) | manual (adımlarla) */
export function useInstall() {
  const state = useSyncExternalStore(subscribe, snapshot, () => "manual");

  useEffect(() => {
    navigator.serviceWorker?.register("/panel-sw.js", { scope: "/admin", updateViaCache: "none" }).catch(() => undefined);
  }, []);

  return {
    state,
    install: async () => {
      const event = prompt;
      if (!event) return;
      // Tarayıcı bu olayı yalnız bir kez kullandırır.
      prompt = null;
      await event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === "accepted") installed = true;
      notify();
    },
  };
}
