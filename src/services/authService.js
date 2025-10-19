import { auth, db } from "@/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

// creates user and saves base profile with role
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
      profileComplete: false,
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
  return cred.user;
}

// logs in with email/password
export function loginUser({ email, password }) {
  return signInWithEmailAndPassword(auth, email, password);
}

// sends password reset email
export function resetPassword(email) {
  return sendPasswordResetEmail(auth, email);
}

// subscribes to auth changes
export function onUserStateChange(cb) {
  return onAuthStateChanged(auth, cb);
}

// returns current user
export function getCurrentUser() {
  console.log("In Auth", auth.currentUser);
  return auth.currentUser;
}

// signs out
export function logout() {
  return signOut(auth);
}

// fetches user document
export async function fetchUserDoc(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

// updates user document fields
export async function updateUserDoc(uid, data) {
  await updateDoc(doc(db, "users", uid), data);
}

// maps firebase errors to readable text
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
