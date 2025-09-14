import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore, getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

[
  "VITE_FB_API_KEY",
  "VITE_FB_AUTH_DOMAIN",
  "VITE_FB_PROJECT_ID",
  "VITE_FB_STORAGE_BUCKET",
  "VITE_FB_MESSAGING_SENDER_ID",
  "VITE_FB_APP_ID",
].forEach((k) => {
  if (!import.meta.env[k]) throw new Error(`Missing ${k} in .env`);
});

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FB_API_KEY,
  authDomain: import.meta.env.VITE_FB_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FB_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FB_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FB_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FB_APP_ID,
};

const firebaseConfig2 = {
  apiKey: "AIzaSyBLUPc580ie0lj4c0RVfMI_y-Gc5zJaQws",
  authDomain: "youth-wellbeing.firebaseapp.com",
  projectId: "youth-wellbeing",
  storageBucket: "youth-wellbeing.firebasestorage.app",
  messagingSenderId: "469161469150",
  appId: "1:469161469150:web:df68a5482fe45cbb314e4f",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = initializeFirestore(app, {
  experimentalAutoDetectLongPolling: true,
  useFetchStreams: false,
});

export const storage = getStorage(app);

export default app;
