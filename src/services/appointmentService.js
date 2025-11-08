import { db } from "@/firebase";
import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  orderBy,
  serverTimestamp,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";

// ---- helpers ----
function toKey(d) {
  const dt = typeof d === "string" ? new Date(d) : d;
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
function clampText(s, n = 120) {
  return String(s || "")
    .replace(/[<>]/g, "")
    .slice(0, n)
    .trim();
}
function toMillis(x) {
  return typeof x === "number" ? x : new Date(x).getTime();
}
function overlaps(aStart, aEnd, bStart, bEnd) {
  return toMillis(aStart) < toMillis(bEnd) && toMillis(aEnd) > toMillis(bStart);
}

// ---- core API ----

// Create appointment with basic conflict guard (same-day window by counsellor)
export async function createAppointment(payload) {
  const title = clampText(payload.title);
  const notes = clampText(payload.notes, 800);
  const start = new Date(payload.start);
  const end = new Date(payload.end);

  if (!(payload.createdBy && payload.createdByUid))
    throw new Error("auth_required");
  if (!payload.counsellorUid) throw new Error("counsellor_required");
  if (!title || title.length < 3) throw new Error("title_invalid");
  if (!(start instanceof Date) || isNaN(start))
    throw new Error("start_invalid");
  if (!(end instanceof Date) || isNaN(end)) throw new Error("end_invalid");
  if (end <= start) throw new Error("range_invalid");

  const ms = end - start;
  const minMs = 30 * 60 * 1000;
  const maxMs = 2 * 60 * 60 * 1000;
  if (ms < minMs) throw new Error("too_short");
  if (ms > maxMs) throw new Error("too_long");

  const now = Date.now();
  if (start.getTime() < now) throw new Error("past_not_allowed");

  const hh = start.getHours();
  const hhEnd = end.getHours();
  if (hh < 9 || hhEnd > 17 || (hhEnd === 17 && end.getMinutes() > 0)) {
    throw new Error("outside_office_hours");
  }

  const dateKey = toKey(start);

  // Conflict check (same-day for counsellor)
  const q = query(
    collection(db, "appointments"),
    where("counsellorUid", "==", payload.counsellorUid),
    where("dateKey", "==", dateKey)
  );
  const snap = await getDocs(q);
  const sameDay = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const conflict = sameDay.some((a) =>
    overlaps(a.startTS, a.endTS, start.getTime(), end.getTime())
  );

  if (conflict) throw new Error("conflict");

  const docData = {
    title,
    notes,
    startISO: start.toISOString(),
    endISO: end.toISOString(),
    startTS: start.getTime(),
    endTS: end.getTime(),
    dateKey,
    createdBy: payload.createdBy,
    createdByUid: payload.createdByUid,
    counsellorUid: payload.counsellorUid,
    counsellorName: payload.counsellorName || "",
    attendeeUid: payload.attendeeUid || payload.createdByUid, // youth
    status: "pending", // pending | confirmed | cancelled
    createdAt: serverTimestamp(),
  };
  const ref = await addDoc(collection(db, "appointments"), docData);
  return { id: ref.id, ...docData };
}

// Cancel (soft) or delete
export async function cancelAppointment(id) {
  await updateDoc(doc(db, "appointments", id), { status: "cancelled" });
}
export async function deleteAppointment(id) {
  await deleteDoc(doc(db, "appointments", id));
}

// ---- retrieval (for calendar & later analytics) ----

export async function getAppointmentsForUser(uid) {
  const q1 = query(
    collection(db, "appointments"),
    where("createdByUid", "==", uid)
  );
  const q2 = query(
    collection(db, "appointments"),
    where("attendeeUid", "==", uid)
  );
  const [s1, s2] = await Promise.all([getDocs(q1), getDocs(q2)]);
  const rows = [...s1.docs, ...s2.docs].map((d) => ({ id: d.id, ...d.data() }));
  return rows.sort((a, b) => a.startTS - b.startTS);
}

export async function getAppointmentsByCounsellor(uid, options = {}) {
  const qs = [
    query(collection(db, "appointments"), where("counsellorUid", "==", uid)),
  ];
  if (options.dateKey) {
    qs[0] = query(
      collection(db, "appointments"),
      where("counsellorUid", "==", uid),
      where("dateKey", "==", options.dateKey)
    );
  }
  const snap = await getDocs(qs[0]);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return rows.sort((a, b) => a.startTS - b.startTS);
}

export async function getAllAppointments() {
  const snap = await getDocs(collection(db, "appointments"));
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return rows.sort((a, b) => a.startTS - b.startTS);
}

// Light summary for dashboards/analytics later
export async function getAppointmentSummary() {
  const rows = await getAllAppointments();
  const byCounsellor = {};
  const byStatus = { pending: 0, confirmed: 0, cancelled: 0 };
  for (const r of rows) {
    byCounsellor[r.counsellorUid] = (byCounsellor[r.counsellorUid] || 0) + 1;
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  }
  return { count: rows.length, byCounsellor, byStatus };
}

// Utility: list counsellors for the dropdown
export async function listCounsellors() {
  // stored in users collection with role: 'counsellor'
  const snap = await getDocs(
    query(collection(db, "users"), where("role", "==", "counsellor"))
  );
  return snap.docs.map((d) => ({ uid: d.id, ...(d.data() || {}) }));
}
