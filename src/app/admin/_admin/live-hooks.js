"use client";

import { useSyncExternalStore } from "react";
import { CHART_DAYS } from "./overview-data";
import { useTraffic } from "./use-traffic";

const subscribe = (ms) => (notify) => {
  const timer = setInterval(notify, ms);
  return () => clearInterval(timer);
};
const everySecond = subscribe(1000);
const everyMinute = subscribe(20000);

/** Saniyelik zaman (saat için). */
export const useSecond = () => useSyncExternalStore(everySecond, () => Math.floor(Date.now() / 1000), () => 0) * 1000;
/** Dakikalık zaman (hesaplar için; her saniye yeniden hesaplanmasın). */
export const useMinute = () => useSyncExternalStore(everyMinute, () => Math.floor(Date.now() / 60000), () => 0) * 60000;

const reducedQuery = "(prefers-reduced-motion: reduce)";
export const isReduced = () => typeof window !== "undefined" && window.matchMedia(reducedQuery).matches;

/** Son 14 günün ziyaretleri, canlı. Hiçbir yoldan okunamıyorsa access = "restricted". */
export function useVisits() {
  const { events, status } = useTraffic({ days: CHART_DAYS, every: 20000 });
  return { items: events, access: status === "failed" ? "restricted" : status === "loading" ? "loading" : "ready" };
}
