import { auth, db } from "@/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

// creates user, sets displayName, and stores role in Firestore
export async function registerUser({ name, email, password, role }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (name) await updateProfile(cred.user, { displayName: name });
  await setDoc(
    doc(db, "users", cred.user.uid),
    {
      uid: cred.user.uid,
      name: name || "",
      email,
      role, // 'youth' | 'counsellor'
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
  return cred.user;
}

// logs in a user with email/password
export function loginUser({ email, password }) {
  return signInWithEmailAndPassword(auth, email, password);
}

// sends a password reset email
export function resetPassword(email) {
  return sendPasswordResetEmail(auth, email);
}

// subscribes to auth state changes
export function onUserStateChange(cb) {
  return onAuthStateChanged(auth, cb);
}

// returns the current user
export function getCurrentUser() {
  return auth.currentUser;
}

// signs out the current user
export function logout() {
  return signOut(auth);
}

// maps Firebase errors to readable messages
export function mapAuthError(err) {
  const code = err?.code || "";
  const map = {
    "auth/invalid-email": "Invalid email address.",
    "auth/user-disabled": "This account is disabled.",
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/email-already-in-use": "Email is already registered.",
    "auth/weak-password": "Password is too weak.",
    "auth/too-many-requests": "Too many attempts. Try again later.",
  };
  return map[code] || "Something went wrong. Please try again.";
}
