import "server-only";
import { applicationDefault, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

export const EMULATOR = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";
const APP_NAME = "panel-sunucu";

/** Sunucunun Firestore'u. App Hosting'in kendi kimliğiyle çalışır, istemci kurallarına takılmaz. */
export function adminDb() {
  if (EMULATOR) process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8980";
  const app = getApps().some((item) => item.name === APP_NAME)
    ? getApp(APP_NAME)
    : initializeApp(EMULATOR ? { projectId: "demo-akc" } : { projectId: "akc-oto-kilif", credential: applicationDefault() }, APP_NAME);
  return getFirestore(app);
}
