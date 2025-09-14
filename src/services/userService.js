import { auth, db } from "@/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { updateProfile } from "firebase/auth";

// gets user document
export async function getUserDoc(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

// updates user document
export async function updateUserDoc(uid, data) {
  await updateDoc(doc(db, "users", uid), data);
}

// updates auth profile (display name/photo)
export async function updateAuthProfile(data) {
  if (!auth.currentUser) return;
  await updateProfile(auth.currentUser, data);
}
