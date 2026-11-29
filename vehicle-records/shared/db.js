// ============================================================
// Data layer — one interface, two backends:
//
//   1. Firebase Cloud Firestore  (production mode)
//      Config is loaded in this order:
//        a) /api/config endpoint       (Vercel Environment Variables)
//        b) shared/firebase-config.js  (local development)
//      See api/config.js and README.md.
//
//   2. Browser localStorage      (demo mode)
//      Used only while no Firebase config is available, so you
//      can test both panels immediately. Data stays in this
//      browser only — it is NOT the final database. Open tabs
//      on the same browser still sync via the `storage` event.
//
// Both panels import this module, so they always read and write
// the same data. In Firestore mode, changes sync in real time
// across every device that opens either panel.
// ============================================================

import {
  firebaseConfig,
  isFirebaseConfigured,
  isValidFirebaseConfig,
} from "./firebase-config.js";

const COLLECTION_NAME = "vehicle_records";
const DEMO_STORAGE_KEY = "vehicle_records_demo_v1";
const FIREBASE_VERSION = "10.12.2";

let mode = "demo"; // "firestore" | "demo"
let activeConfig = null; // resolved Firebase config (firestore mode)
let firestoreDb = null; // Firestore instance (firestore mode)
let F = null; // Firestore SDK namespace (firestore mode)
const localListeners = new Set();

// ---------- config loading ----------

/**
 * Resolve the Firebase config:
 *   1. /api/config — Vercel Environment Variables (production)
 *   2. shared/firebase-config.js — local development fallback
 * Returns null when neither is configured (demo mode).
 */
async function loadConfig() {
  try {
    const res = await fetch("/api/config", {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const cfg = await res.json();
      if (isValidFirebaseConfig(cfg)) return cfg;
    }
  } catch {
    // Not deployed (local dev / file://) — fall through.
  }
  if (isFirebaseConfigured()) return firebaseConfig;
  return null;
}

// ---------- helpers ----------

function normalizeRecord(id, raw) {
  const toISO = (v) => {
    if (!v) return "";
    if (typeof v === "string") return v;
    if (typeof v.toDate === "function") return v.toDate().toISOString(); // Firestore Timestamp
    if (v instanceof Date) return v.toISOString();
    return String(v);
  };
  return {
    id,
    date: raw.date || "",
    driverName: raw.driverName || "",
    driverMobile: String(raw.driverMobile || "").trim(),
    fromLocation: raw.fromLocation || "",
    toLocation: raw.toLocation || "",
    chassisNumber: String(raw.chassisNumber || "").trim(),
    totalAmount: Number(raw.totalAmount) || 0,
    companyAdvance: Number(raw.companyAdvance) || 0,
    abbuAdvance: Number(raw.abbuAdvance) || 0,
    createdAt: toISO(raw.createdAt),
    updatedAt: toISO(raw.updatedAt),
  };
}

// ---------- demo backend (localStorage) ----------

function readDemoRecords() {
  try {
    const parsed = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.map((r) => normalizeRecord(r.id, r)) : [];
  } catch {
    return [];
  }
}

function notifyLocalListeners() {
  const records = readDemoRecords();
  localListeners.forEach((listener) => {
    try {
      listener(records);
    } catch (err) {
      console.error(err);
    }
  });
}

function writeDemoRecords(records) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(records));
  notifyLocalListeners();
}

// Keep other open tabs in sync (demo mode only).
window.addEventListener("storage", (event) => {
  if (mode === "demo" && event.key === DEMO_STORAGE_KEY) notifyLocalListeners();
});

// ---------- public API ----------

/** Initialize the data layer. Returns "firestore" or "demo". */
export async function initDB() {
  activeConfig = await loadConfig();
  if (activeConfig) {
    try {
      const appModule = await import(
        `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app.js`
      );
      F = await import(
        `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore.js`
      );
      const app = appModule.initializeApp(activeConfig);
      firestoreDb = F.getFirestore(app);
      mode = "firestore";
    } catch (err) {
      console.error("Firebase could not be initialised. Falling back to demo mode.", err);
      mode = "demo";
    }
  }
  return mode;
}

export function getMode() {
  return mode;
}

/**
 * Subscribe to live updates.
 * onData(records) is called immediately with current data and again
 * on every change. Returns an unsubscribe function.
 */
export function subscribeRecords(onData, onError) {
  if (mode === "firestore") {
    const collectionRef = F.collection(firestoreDb, COLLECTION_NAME);
    return F.onSnapshot(
      collectionRef,
      (snapshot) => {
        const records = snapshot.docs.map((d) => normalizeRecord(d.id, d.data()));
        onData(records);
      },
      (err) => {
        console.error("Firestore listener error:", err);
        if (onError) onError(err);
      }
    );
  }
  localListeners.add(onData);
  onData(readDemoRecords());
  return () => localListeners.delete(onData);
}

/** Add a new record. `data` must already be validated/cleaned. */
export async function addRecord(data) {
  if (mode === "firestore") {
    await F.addDoc(F.collection(firestoreDb, COLLECTION_NAME), {
      ...data,
      createdAt: F.serverTimestamp(),
      updatedAt: F.serverTimestamp(),
    });
    return;
  }
  const now = new Date().toISOString();
  const records = readDemoRecords();
  records.push({
    ...data,
    id: `demo_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now,
    updatedAt: now,
  });
  writeDemoRecords(records);
}

/** Update an existing record by id. */
export async function updateRecord(id, data) {
  if (mode === "firestore") {
    await F.updateDoc(F.doc(firestoreDb, COLLECTION_NAME, id), {
      ...data,
      updatedAt: F.serverTimestamp(),
    });
    return;
  }
  const records = readDemoRecords().map((r) =>
    r.id === id ? { ...r, ...data, updatedAt: new Date().toISOString() } : r
  );
  writeDemoRecords(records);
}

/** Delete a record by id. Callers must confirm with the user first. */
export async function deleteRecord(id) {
  if (mode === "firestore") {
    await F.deleteDoc(F.doc(firestoreDb, COLLECTION_NAME, id));
    return;
  }
  writeDemoRecords(readDemoRecords().filter((r) => r.id !== id));
}
