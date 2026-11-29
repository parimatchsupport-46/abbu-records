// ============================================================
// Vercel Serverless Function — /api/config
// ============================================================
// Returns the Firebase web config from Vercel Environment
// Variables, so the config never has to be hardcoded in the
// repo. The frontend (shared/db.js) fetches this endpoint on
// startup; if it is unavailable (local dev), it falls back to
// shared/firebase-config.js, and then to demo mode.
//
// Set these in Vercel Dashboard -> Project -> Settings ->
// Environment Variables:
//   FIREBASE_API_KEY
//   FIREBASE_AUTH_DOMAIN
//   FIREBASE_PROJECT_ID
//   FIREBASE_STORAGE_BUCKET
//   FIREBASE_MESSAGING_SENDER_ID
//   FIREBASE_APP_ID
//
// NOTE: These values are NOT secrets (the Firebase web config
// is public by design). Keeping them in env vars simply keeps
// the repo clean and lets you change projects without code
// edits. Database security comes from Firestore Security
// Rules, not from this config.
// ============================================================

export default function handler(req, res) {
  const config = {
    apiKey: process.env.FIREBASE_API_KEY || "",
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || "",
    projectId: process.env.FIREBASE_PROJECT_ID || "",
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "",
    appId: process.env.FIREBASE_APP_ID || "",
  };

  res.setHeader("Cache-Control", "no-store");
  res.status(200).json(config);
}
