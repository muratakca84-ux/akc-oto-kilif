"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { collection, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { CHART_DAYS } from "./overview-data";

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

/** Son 14 günün ziyaretleri, canlı. Kurallar izin vermezse access = "restricted". */
export function useVisits() {
  const [state, setState] = useState({ items: [], access: "loading" });
  useEffect(() => {
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - CHART_DAYS + 1);
    return onSnapshot(
      query(collection(db, "analyticsEvents"), where("createdAt", ">=", from), orderBy("createdAt", "desc"), limit(800)),
      (snapshot) => setState({ items: snapshot.docs.map((item) => ({ id: item.id, ...item.data({ serverTimestamps: "estimate" }) })), access: "ready" }),
      () => setState({ items: [], access: "restricted" })
    );
  }, []);
  return state;
}
