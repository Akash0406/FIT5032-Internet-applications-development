import app, { db } from "@/firebase";
import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  updateDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  runTransaction,
  deleteDoc,
} from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";

// creates a workshop by host
export async function createWorkshop(payload) {
  const data = {
    title: payload.title,
    date: payload.date,
    mode: payload.mode,
    summary: payload.summary || "",
    tags: payload.tags || [],
    capacity: Number(payload.capacity || 0),
    hostUid: payload.hostUid,
    hostName: payload.hostName || "",
    attendees: [],
    ratingSum: 0,
    ratingCount: 0,
    createdAt: serverTimestamp(),
  };
  await addDoc(collection(db, "workshops"), data);
}

// gets all workshops (soonest first)
export async function getAllWorkshops() {
  const snap = await getDocs(collection(db, "workshops"));
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return rows.sort((a, b) => new Date(a.date) - new Date(b.date));
}

// gets workshops hosted by a user
export async function getWorkshopsByHost(uid) {
  const q = query(collection(db, "workshops"), where("hostUid", "==", uid));
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return rows.sort((a, b) => new Date(a.date) - new Date(b.date));
}

// gets workshops a user attends
export async function getSubscribedWorkshops(uid) {
  const q = query(
    collection(db, "workshops"),
    where("attendees", "array-contains", uid)
  );
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return rows.sort((a, b) => new Date(a.date) - new Date(b.date));
}

// adds user to attendees
export async function subscribeToWorkshop(id, uid) {
  await updateDoc(doc(db, "workshops", id), { attendees: arrayUnion(uid) });
}

// removes user from attendees
export async function unsubscribeFromWorkshop(id, uid) {
  await updateDoc(doc(db, "workshops", id), { attendees: arrayRemove(uid) });
}

// deletes a workshop (host only)
export async function deleteWorkshop(id) {
  await deleteDoc(doc(db, "workshops", id));
}

// gets user's rating for a workshop
export async function getUserWorkshopRating(workshopId, uid) {
  const rRef = doc(db, "workshops", workshopId, "ratings", uid);
  const s = await getDoc(rRef);
  return s.exists() ? s.data() : null;
}

// sets/updates rating and keeps aggregate in sync
export async function setWorkshopRating(workshopId, uid, rating, comment = "") {
  const wRef = doc(db, "workshops", workshopId);
  const rRef = doc(db, "workshops", workshopId, "ratings", uid);

  await runTransaction(db, async (tx) => {
    const [wSnap, rSnap] = await Promise.all([tx.get(wRef), tx.get(rRef)]);
    if (!wSnap.exists()) throw new Error("Workshop not found");
    const w = wSnap.data();

    const prev = rSnap.exists()
      ? rSnap.data().rating ?? rSnap.data().value ?? 0
      : null;
    const oldSum = Number(w.ratingSum || 0);
    const oldCnt = Number(w.ratingCount || 0);
    const newSum = prev == null ? oldSum + rating : oldSum - prev + rating;
    const newCnt = prev == null ? oldCnt + 1 : oldCnt;

    tx.update(wRef, { ratingSum: newSum, ratingCount: newCnt });
    tx.set(
      rRef,
      { uid, rating, value: rating, comment, updatedAt: serverTimestamp() },
      { merge: true }
    );
  });
}

export async function fetchWorkshopsPage({
  pageSize = 10,
  pageCursor = null,
  sortBy = "date",
  sortDir = "asc",
  filters = { title: "", hostName: "", mode: "", tag: "", global: "" },
}) {
  const functions = getFunctions(app, "australia-southeast1");
  const fn = httpsCallable(functions, "listWorkshops");
  const res = await fn({ pageSize, pageCursor, sortBy, sortDir, filters });
  console.log(res);
  return res.data; // { items, nextCursor }
}
