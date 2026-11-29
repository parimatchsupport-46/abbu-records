# 🚗 Vehicle Records Management System

> A simple record system for our family vehicle transportation business.
> Phone par record save karo → computer/tablet par turant dikh jayega! 📱💻

---

## ✨ Kya-kya hai is system mein?

| Panel | Kiske liye | Kya karta hai |
|---|---|---|
| 📊 **Tables Panel** | Desktop / Laptop / Tablet | Saare records ek table mein — search, filter, edit, delete, totals aur CSV backup |
| 📱 **Control Panel** | Mobile Phone | Trip record add karne ka simple form — Remaining Amount live dikhta hai |

**Tech:** HTML + CSS + Vanilla JavaScript + Firebase Firestore
**Hosting:** Vercel (free) ☁️
**No** React ❌ · **No** Node.js ❌ · **No** PHP ❌ · **No** custom backend ❌

---

## 📁 Project Structure

```
vehicle-records/
├── 📖 README.md                 ← yahi file
├── 🔒 firestore.rules           ← database security rules
├── ⚙️ .env.example              ← Vercel variable names (reference)
├── api/
│   └── config.js                ← Vercel function: env vars se Firebase config deta hai
├── shared/
│   ├── firebase-config.js       ← local development ke liye config (Vercel par zaroori nahi)
│   ├── db.js                    ← data layer (dono panels ke liye ek hi)
│   └── utils.js                 ← validation + ₹ calculation
├── tables-panel/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── control-panel/
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── tests/
    └── utils.test.mjs           ← logic tests (optional)
```

> 💡 Dono panels ek hi `shared/` folder use karte hain — isliye calculation
> har jagah bilkul same rehti hai. ✅

---

## 🚀 Step 1 — Pehle demo mode mein try karo

Firebase setup karne se pehle, app **demo mode** mein chalti hai —
records sirf is browser mein save hote hain, taaki aap sab features
abhi test kar sako. Peeli banner dikhegi — wo demo mode ka sign hai. 🟡

> ⚠️ **Demo data final database nahi hai!** Asli use ke liye Firebase
> connect karo (Step 2). Demo records browser mein hi rahenge,
> Firebase mein nahi jayenge.

### ▶️ Local par kaise chalaye?

JavaScript modules ki wajah se app ko `http://` par chalana padega —
`.html` file double-click karke nahi chalegi. ❌

```bash
npx serve .
# ya
python3 -m http.server 8000
```

Phir browser mein kholo:

| Panel | URL |
|---|---|
| 📊 Tables Panel | `http://localhost:8000/tables-panel/` |
| 📱 Control Panel | `http://localhost:8000/control-panel/` |

---

## 🔥 Step 2 — Firebase Firestore banao (5 minute)

- [ ] **1.** [console.firebase.google.com](https://console.firebase.google.com) par jao → **Add project**
- [ ] **2.** Project ka naam rakho, jaise `vehicle-records`
- [ ] **3.** **Firestore Database → Create database**
  - Mode: **Start in production mode** 🔒
  - Region: `asia-south1` (Mumbai) — India ke liye sabse fast
- [ ] **4.** Web app icon (`</>`) click karo → `firebaseConfig` copy karo
  (ye 6 values Vercel mein dalni hain — Step 3)

> 🔑 **apiKey secret hai kya?** Nahi! Ye sirf project ko pehchanta hai,
> public hona normal hai. Data ki asli suraksha **Security Rules** se hoti hai
> (Step 4 dekho), is config se nahi.

---

## ☁️ Step 3 — Vercel par deploy karo + config lagao

### 3A. Code Vercel par dalo

- [ ] **1.** Is folder ko **GitHub** par push karo
- [ ] **2.** [vercel.com](https://vercel.com) → **Add New → Project** → GitHub repo select karo
- [ ] **3.** Framework Preset: **Other** (koi build nahi — plain HTML hai)
- [ ] **4.** **Deploy** dabao 🎉

### 3B. Firebase config Vercel variables mein dalo

- [ ] **1.** Vercel Dashboard → apna Project → **Settings → Environment Variables**
- [ ] **2.** Ye 6 variables add karo (values Firebase Console se copy karke):

| Variable Name | Value (Firebase se) |
|---|---|
| `FIREBASE_API_KEY` | `apiKey` ki value |
| `FIREBASE_AUTH_DOMAIN` | `authDomain` ki value |
| `FIREBASE_PROJECT_ID` | `projectId` ki value |
| `FIREBASE_STORAGE_BUCKET` | `storageBucket` ki value |
| `FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` ki value |
| `FIREBASE_APP_ID` | `appId` ki value |

- [ ] **3.** **Redeploy** karo (variables ke baad redeploy zaroori hai)
- [ ] **4.** Dono panels kholo → badge **"Connected to Firebase"** 🟢

> ⚙️ **Kaise kaam karta hai?**
> `api/config.js` ek chhota Vercel function hai jo env variables se config
> browser ko deta hai. `shared/db.js` pehle `/api/config` try karta hai —
> mil jaye toh Firebase mode, nahi toh local config, phir demo mode.
> Config repo mein hardcode nahi hota, isliye project badalna ho toh
> sirf Vercel variables badlo, code nahi. ✅

### 3C. Local development (optional)

Localhost par Firebase chahiye toh `shared/firebase-config.js` mein
wahi 6 values paste kar do. Vercel par ye file use nahi hoti —
wahan env variables kaam karte hain.

---

## 🔒 Step 4 — Security Rules (production se pehle zaroor padho!)

`firestore.rules` file **default mein sab access band** rakhti hai. Ye jaan-bujh
kar hai — login screen abhi nahi hai, aur `allow read, write: if true` jaisi
public rules lagayi toh **internet par koi bhi** aapke records padh/edit/delete
kar sakta hai. ❌ **Kabhi bhi production mein public rules mat lagana!**

### 🧪 Testing ke liye (temporary)

Database banate time **Start in test mode** choose kar sakte ho.
Test mode **30 din mein apne-aap band** ho jata hai — sirf try karne ke liye
theek hai, asli use se pehle secure setup lagana padega.

### 🛡️ Production ke liye secure tareeka (zaroori!)

- [ ] **1.** Firebase Console → **Authentication** → Email/Password enable karo
- [ ] **2.** Family ke accounts banao
- [ ] **3.** Dono panels mein simple login screen lagao (Version 2 mein)
- [ ] **4.** Ye rules deploy karo:

```
match /vehicle_records/{recordId} {
  // Sirf login kiya hua user records padh sakta hai
  allow read: if request.auth != null;

  // Sirf login kiya hua user record bana sakta hai, amounts valid hone chahiye
  allow create: if request.auth != null
    && request.resource.data.totalAmount is number
    && request.resource.data.companyAdvance is number
    && request.resource.data.abbuAdvance is number
    && request.resource.data.companyAdvance >= 0
    && request.resource.data.abbuAdvance >= 0
    && request.resource.data.companyAdvance + request.resource.data.abbuAdvance
         <= request.resource.data.totalAmount;

  // Edit / delete bhi sirf login ke baad
  allow update, delete: if request.auth != null;
}
```

### ➕ Extra suraksha (production mein)

- ✅ **Firebase App Check** enable karo (bots ko rokta hai)
- ✅ Google Cloud Console mein **API key** ko apne domains tak restrict karo
- ✅ Firebase project ka access kam se kam logon ke paas rakho

> 📤 **Rules deploy kaise karein?**
> Firebase Console → Firestore Database → **Rules** tab → rules paste karo → **Publish**
> (ya CLI: `firebase deploy --only firestore:rules`)

---

## 🔄 Dono panels kaise sync hote hain?

- 📱💻 Dono panels ek hi Firestore collection use karte hain: **`vehicle_records`**
- ⚡ Real-time listener (`onSnapshot`) — koi bhi add/edit/delete kare,
  dusre panel mein **turant** dikhta hai, refresh ki zaroorat nahi
- 📝 Har record mein save hota hai:
  `date`, `driverName`, `fromLocation`, `toLocation`, `totalAmount`,
  `companyAdvance`, `abbuAdvance`, `createdAt`, `updatedAt`
- 🧮 **Remaining Amount** hamesha calculate hota hai:
  `Total − Company Advance − Abbu Advance` (kabhi store nahi hota,
  isliye galat nahi ho sakta)

---

## 💰 Financial Rules (dono panels mein same)

| Situation | Kya karna hai |
|---|---|
| Company se advance mila | **Company Advance** mein amount, Abbu Advance = `0` |
| Abbu se advance mila | **Abbu Advance** mein amount, Company Advance = `0` |
| Koi advance nahi | Dono = `0` |

**Rules jo app khud check karti hai:**

- ❌ Advance negative nahi ho sakta
- ❌ **Company + Abbu Advance > Total Amount** toh record save nahi hoga
- ✅ Amount kabhi ek field se dusre mein auto-move nahi hota

---

## 💾 Backup Plan (data safe rahe!)

| Backup | Kaise |
|---|---|
| 📥 **CSV Export** (built-in) | Tables Panel → **Export CSV (Backup)** button → file download → Google Drive / pen drive mein rakho (hafte mein 1 baar) |
| ☁️ **Firestore Auto Export** | Google Cloud Console → Firestore **point-in-time recovery** + daily export Cloud Storage mein — galti se delete ho toh bhi recover |
| 🔑 **Offline copy** | CSV ki ek copy hamesha kahin safe jagah rakho |

---

## 🛠️ Troubleshooting

| Problem 😕 | Solution ✅ |
|---|---|
| Page blank aa raha hai | `http://` par chalao (Step 1), `file://` par nahi |
| Badge "Demo mode" dikh raha hai (local) | `firebase-config.js` mein placeholder values hain — Step 3C dekho |
| Deployed site par "Demo mode" | Vercel env variables set nahi hue ya redeploy nahi kiya — Step 3B |
| "Could not load records" | Rules access rok rahe hain ya internet nahi hai — Step 4 check karo |
| Phone par save kiya, table mein nahi dikha | Dono panels same Firebase project use kar rahe hain? Table refresh karo |
| Permission denied error | Current phase ke hisaab se sahi rules deploy karo (Step 4) |

---

## 🚫 Version 1 mein ye nahi hai (future mein aa sakta hai)

Login/signup · Driver profiles · Payment history · Monthly reports ·
PDF export · Multiple user roles · Advanced accounting

> Ye sab future versions mein add ho sakte hain — database structure
> badalne ki zaroorat nahi padegi. 🎉

---

<p align="center">

**Banaya gaya pyaar ke saath, ek family business ke liye** ❤️🚗

</p>
