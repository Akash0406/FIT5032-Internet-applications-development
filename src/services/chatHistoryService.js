import { db } from "@/firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  getDocs,
  deleteDoc,
  doc,
  writeBatch,
} from "firebase/firestore";

export async function saveMessage(uid, sessionId, { role, text }) {
  const ref = collection(db, "chats", uid, "sessions", sessionId, "messages");
  await addDoc(ref, { role, text, ts: serverTimestamp() });
}

export async function loadSessions(uid, limitTo = 20) {
  // In a simple version we derive sessions by listing collections—here we just show last N by querying message timestamps.
  // For deterministic lists, you could also add a parent doc per session with a createdAt field.
  // For now, we’ll return message groups per session (client component will query per session).
  return []; // we’ll query per selected session below
}

export async function loadMessages(uid, sessionId) {
  const ref = collection(db, "chats", uid, "sessions", sessionId, "messages");
  const snap = await getDocs(query(ref, orderBy("ts", "asc")));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function clearHistory(uid, sessionId) {
  const ref = collection(db, "chats", uid, "sessions", sessionId, "messages");
  const snap = await getDocs(ref);
  const batch = writeBatch(db);
  snap.forEach((docSnap) => batch.delete(docSnap.ref));
  await batch.commit();
}
