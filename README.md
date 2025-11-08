# Youth Wellbeing Portal — FIT5032 Internet Applications Development

A Vue 3 + Firebase web app that curates youth wellbeing resources and workshops with auth‑gated dashboards.

**Live Demo:** https://youth-wellbeing-48d40.web.app/

**Repository:** https://github.com/Akash0406/FIT5032-Internet-applications-development

---

## ✨ Features
- **Authentication**: Email/password via Firebase Authentication; protected routes for signed‑in users.
- **Dashboard**: Quick links to wellbeing resources and user actions.
- **Resources & Workshops**: Browse content; (optional) register interest/attendance.
- **Basic CRUD with Firestore**: Store and read app data (rules enforced in `firestore.rules`).
- **Deployable**: Configured for Firebase Hosting; Cloud Functions folder scaffolded for future server logic.

> Notes: Exact feature depth depends on the current sprint; see issues/commits for progress.

---

## 🧱 Tech Stack
- **Frontend:** Vue 3 with **Vite**
- **Styling:** CSS (framework‑agnostic; add Bootstrap/Tailwind if desired)
- **Backend:** Firebase suite — **Auth**, **Cloud Firestore**, **Cloud Functions**, **Hosting**

---

## 🗂️ Project Structure (high level)
```
FIT5032-Internet-applications-development/
├─ functions/              # (Optional) Cloud Functions source
├─ public/                 # Static assets
├─ src/                    # Vue 3 application
│  ├─ components/          # Reusable UI components
│  ├─ views/ or pages/     # Route views
│  ├─ router/              # Client-side routing
│  └─ assets/              # Images, styles
├─ .env.example            # Example env vars for local dev
├─ firebase.json           # Firebase Hosting/Functions config
├─ firestore.rules         # Firestore security rules
├─ firestore.indexes.json  # Firestore composite indexes
├─ package.json            # Scripts & deps
└─ vite.config.js          # Vite configuration
```

---

## 🚀 Getting Started

### 1) Clone & Install
```bash
git clone https://github.com/Akash0406/FIT5032-Internet-applications-development.git
cd FIT5032-Internet-applications-development
npm install
```

### 2) Environment Variables
Copy `.env.example` → `.env` (or `.env.local`) and set your Firebase web app config. With Vite, variables should start with `VITE_`:

```bash
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id   # optional
```

### 3) Run Locally
```bash
npm run dev     # Start Vite dev server
npm run build   # Production build
npm run preview # Preview the production build
```

---

## ☁️ Firebase Setup (one‑time)
1. **Create a Firebase project** in the Firebase Console.
2. **Enable products** you use (Auth, Firestore, Hosting, Functions).
3. **Create a Web App** → copy config into your `.env`.
4. **Init Hosting (optional locally):**
   ```bash
   npm i -g firebase-tools
   firebase login
   firebase init hosting firestore functions   # choose what you need
   ```
5. **Security Rules:** Edit `firestore.rules` to least‑privilege; test with the Emulator Suite.

---

## 🔐 Security & Roles (recommended)
- Use **route guards** to block unauthenticated access.
- Limit Firestore reads/writes by user auth (and roles if added later).
- Never commit real secrets; use `.env` only and keep `.env` out of source control.

---

## 🧰 Scripts
Common package scripts (check `package.json`):
- `dev` – start dev server
- `build` – create production build
- `preview` – preview build locally
- (If using Functions) `functions:serve`, `functions:deploy` via Firebase CLI

---

## 📦 Deployment
### Firebase Hosting
```bash
# Build the app
npm run build
# Deploy (requires firebase.json and hosting site set up)
firebase deploy
```
The production site currently lives at **youth-wellbeing-48d40.web.app**.

---

## 📸 Screenshots (optional)
Place images in `docs/screenshots/` and reference them below.
```md
![Home](./docs/screenshots/home.png)
![Dashboard](./docs/screenshots/dashboard.png)
```

---

## 🧭 Roadmap (suggested)
- [ ] Role‑based dashboards (e.g., Youth vs Counsellor)
- [ ] Workshop registration & calendar invites
- [ ] Ratings / feedback module
- [ ] Input validation & form UX polish
- [ ] Unit tests for core flows

---

## 🤝 Contributing
PRs are welcome. Please open an issue for feature requests or bugs.

---

## 📄 License
Specify a license (e.g., MIT) if you want others to reuse this work.
