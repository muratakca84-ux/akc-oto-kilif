"use client";

import { useCallback, useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { isInstalledApp } from "@/lib/installed-app";
import { detectDevice } from "./use-install";

const OFF_KEY = "akc-panel-bildirim-kapali";
const LABELS = { ios: "iPhone / iPad", android: "Android", desktop: "Bilgisayar" };

const isOff = () => {
  try {
    return localStorage.getItem(OFF_KEY) === "1";
  } catch {
    return false;
  }
};
const setOff = (value) => {
  try {
    if (value) localStorage.setItem(OFF_KEY, "1");
    else localStorage.removeItem(OFF_KEY);
  } catch {
    // Gizli pencerede tercih saklanmaz.
  }
};

const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function api(method, body) {
  const token = await auth.currentUser?.getIdToken();
  const response = await fetch("/api/panel-bildirim", {
    method,
    headers: { authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(`bildirim ${response.status}`);
  return data;
}

function toBytes(key) {
  const text = atob(key.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(text, (letter) => letter.charCodeAt(0));
}

const sameKey = (buffer, bytes) => buffer && new Uint8Array(buffer).every((value, index) => value === bytes[index]);

async function subscribe(test) {
  const worker = await navigator.serviceWorker.ready;
  const { publicKey } = await api("GET");
  const key = toBytes(publicKey);
  let subscription = await worker.pushManager.getSubscription();
  if (subscription && !sameKey(subscription.options.applicationServerKey, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ||= await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await api("POST", { subscription: subscription.toJSON(), label: LABELS[detectDevice()], test });
}

/** Çıkış yaparken de çağrılır: bu cihaza artık bildirim gitmez. */
export async function dropPush() {
  if (!supported()) return;
  const worker = await navigator.serviceWorker.getRegistration("/admin");
  const subscription = await worker?.pushManager.getSubscription();
  if (!subscription) return;
  await api("DELETE", { endpoint: subscription.endpoint }).catch(() => undefined);
  await subscription.unsubscribe();
}

function firstState() {
  if (typeof window === "undefined") return "unsupported";
  if (!supported()) return detectDevice() === "ios" && !isInstalledApp() ? "install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission === "default" || isOff()) return "off";
  return "working";
}

/**
 * Uygulama kapalıyken gelen bildirimler.
 * state: unsupported | install (iPhone'da önce ana ekrana eklenmeli) | denied | off | working | on | failed
 */
export function usePush({ ready }) {
  const [state, setState] = useState(firstState);

  // İzin zaten verildiyse kaydı her açılışta tazele; tarayıcı aboneliği zamanla değiştirebilir.
  useEffect(() => {
    if (!ready || firstState() !== "working") return undefined;
    let alive = true;
    subscribe(false)
      .then(() => alive && setState("on"))
      .catch(() => alive && setState("failed"));
    return () => {
      alive = false;
    };
  }, [ready]);

  const enable = useCallback(async () => {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setState(permission === "denied" ? "denied" : "off");
      return;
    }
    setOff(false);
    setState("working");
    try {
      await subscribe(true);
      setState("on");
    } catch {
      setState("failed");
    }
  }, []);

  const disable = useCallback(async () => {
    setOff(true);
    setState("off");
    await dropPush().catch(() => undefined);
  }, []);

  return { state, enable, disable };
}
