import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore, getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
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
