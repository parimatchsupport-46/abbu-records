// ============================================================
// Firebase Configuration — abbu-records-data
// ============================================================
// Ye config ab directly yahan hai, isliye Vercel par bina
// /api/config ke bhi Firebase connect ho jayega.
//
// Vercel Variables (FIREBASE_*) ab optional hain — db.js
// pehle /api/config try karega, na mile toh ye file use karega.
//
// IMPORTANT:
//   - Ye apiKey secret NAHI hai — Firebase web config public
//     hota hai, ye normal hai.
//   - Data ki asli suraksha Firestore Security Rules se hoti
//     hai (firestore.rules), is file se nahi.
// ============================================================

export const firebaseConfig = {
  apiKey: "AIzaSyDU1zWclfD4Jwm4Z4OL1ScgYsiVMVhbfrM",
  authDomain: "abbu-records-data.firebaseapp.com",
  projectId: "abbu-records-data",
  storageBucket: "abbu-records-data.firebasestorage.app",
  messagingSenderId: "919472444353",
  appId: "1:919472444353:web:a27f41cc611f7b9ac05540",
};

/** True when a config object has all required real values. */
export function isValidFirebaseConfig(cfg) {
  return Boolean(
    cfg &&
      cfg.apiKey &&
      cfg.projectId &&
      cfg.appId &&
      !String(cfg.apiKey).startsWith("REPLACE_WITH_") &&
      !String(cfg.projectId).startsWith("REPLACE_WITH_") &&
      !String(cfg.appId).startsWith("REPLACE_WITH_")
  );
}

/** True once the placeholder values above have been replaced. */
export const isFirebaseConfigured = () => isValidFirebaseConfig(firebaseConfig);
