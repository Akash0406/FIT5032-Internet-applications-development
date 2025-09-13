import { auth, db } from "@/firebase";
import {
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

// Sign up (Name, Email, Password) + create minimal user doc (no pre-read)
export async function registerUser({ name, email, password }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });

  // First write only; no need to merge or pre-read for your basic fl
  return cred.user;
}

// Sign in
export async function loginUser({ email, password }) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

// Password reset
export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

// Auth helpers
export function getCurrentUser() {
  return auth.currentUser;
}
export function onUserStateChange(cb) {
  return onAuthStateChanged(auth, cb);
}
export async function logout() {
  await signOut(auth);
}

// Friendlier messages
export function mapAuthError(err) {
  const code = err?.code || "";
  switch (code) {
    case "auth/invalid-email":
      return "That email address looks invalid.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/user-not-found":
      return "No account found with that email.";
    case "auth/wrong-password":
      return "Incorrect password. Please try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    default:
      return err?.message || "Something went wrong.";
  }
}
