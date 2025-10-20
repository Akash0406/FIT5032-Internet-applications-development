const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { defineSecret } = require("firebase-functions/params");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const sendgrid = require("@sendgrid/mail");
const { createEvent } = require("ics");
const { DateTime } = require("luxon");
const { onRequest, onCall } = require("firebase-functions/v2/https");

const { GoogleGenerativeAI } = require("@google/generative-ai");

const fetch = (...args) =>
  import("node-fetch").then(({ default: f }) => f(...args));

admin.initializeApp();
const db = admin.firestore();

// Secrets
const SG_KEY = defineSecret("SENDGRID_API_KEY");
const SG_FROM = defineSecret("SENDGRID_FROM");
const SG_REPLY = defineSecret("SENDGRID_REPLY_TO");
const NOMINATIM_EMAIL = defineSecret("NOMINATIM_EMAIL");
const GEMINI_API_KEY = defineSecret("GEMINI_API_KEY");

const ALLOWED_TOPICS = [
  "mental health",
  "wellbeing",
  "anxiety",
  "depression",
  "stress",
  "mindfulness",
  "counsellor",
  "therapy",
  "workshop",
  "youth",
  "support",
  "coping",
  "self-care",
  "sleep",
  "study stress",
  "this project",
];

function setSGApiKey() {
  const key = SG_KEY.value();
  if (!key) throw new Error("SENDGRID_API_KEY not set");
  sendgrid.setApiKey(key);
}

function toSet(arr) {
  return new Set(Array.isArray(arr) ? arr : []);
}

function diffAdded(beforeArr, afterArr) {
  const b = toSet(beforeArr);
  return [...toSet(afterArr)].filter((x) => !b.has(x));
}

// Build an ICS calendar invite; returns a Promise<string>
function buildICS({ title, host, startISO, endISO, location }) {
  const start = DateTime.fromISO(startISO, { setZone: true });
  const end = endISO
    ? DateTime.fromISO(endISO, { setZone: true })
    : start.plus({ minutes: 60 });

  const startArr = [
    start.year,
    start.month,
    start.day,
    start.hour,
    start.minute,
  ];
  const endArr = [end.year, end.month, end.day, end.hour, end.minute];

  return new Promise((resolve, reject) => {
    createEvent(
      {
        title: `Workshop: ${title}`,
        description: `Hosted by ${host}`,
        location,
        start: startArr,
        end: endArr,
        status: "CONFIRMED",
        organizer: { name: host, email: "no-reply@your-domain.org" },
        alarms: [{ action: "display", trigger: { minutes: 15, before: true } }],
      },
      (err, val) => (err ? reject(err) : resolve(val))
    );
  });
}

/**
 * Trigger: when a workshop document changes.
 * Path: workshops/{workshopId}
 * If a UID is newly added to `attendees`, email them once and mark `emailed.{uid} = true`
 *
 * Expected workshop fields (adapt to your schema if names differ):
 * - title (string)
 * - hostName (string)
 * - mode ("Online" | "In-person")
 * - location (string)
 * - startAtISO (ISO string) OR date (parseable by new Date())
 * - endAtISO (optional ISO string)
 * - attendees (array of uid)
 * - emailed (map of { [uid]: true })
 */
exports.onWorkshopAttendeeAdded = onDocumentWritten(
  {
    region: "australia-southeast1",
    document: "workshops/{workshopId}",
    secrets: [SG_KEY, SG_FROM, SG_REPLY],
    retry: true,
  },
  async (event) => {
    const before = event.data?.before?.data();
    const after = event.data?.after?.data();
    if (!after) return;

    // Only act if attendees changed
    const addedUids = diffAdded(before?.attendees || [], after.attendees || []);
    if (addedUids.length === 0) return;

    const emailedMap = after.emailed || {};
    const toEmailUids = addedUids.filter((uid) => !emailedMap[uid]);
    if (toEmailUids.length === 0) return;

    // Workshop fields
    const title = after.title || "Workshop";
    const host = after.hostName || "Counsellor";
    const mode = after.mode || "Online";
    const location =
      after.location ||
      (mode === "Online" ? "Online (see app for link)" : "TBA");

    let startISO = after.startAtISO || null;
    if (!startISO && after.date) {
      const d = new Date(after.date);
      if (!isNaN(d.getTime())) startISO = d.toISOString();
    }
    const endISO = after.endAtISO || null;

    // Ready SG
    setSGApiKey();
    const from =
      SG_FROM.value() || "Youth Wellbeing <no-reply@your-domain.org>";
    const replyTo = SG_REPLY.value() || undefined;

    // accumulate updates (emailed.{uid} = true)
    const update = {};

    for (const uid of toEmailUids) {
      try {
        const userSnap = await db.doc(`users/${uid}`).get();
        if (!userSnap.exists) {
          logger.warn("User doc missing", { uid });
          continue;
        }
        const user = userSnap.data() || {};
        const email = user.email;
        const name = user.name || user.displayName || "there";
        if (!email) {
          logger.warn("User missing email", { uid });
          continue;
        }

        const whenNice = startISO
          ? DateTime.fromISO(startISO).toFormat("ccc, d LLL yyyy • h:mm a ZZZZ")
          : "See workshop page";

        const html = `
          <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif">
            <h2 style="margin:0 0 12px">You're subscribed 🎉</h2>
            <p>Hi ${name},</p>
            <p>Thanks for subscribing to <strong>${title}</strong>.</p>
            <ul>
              <li><strong>Host:</strong> ${host}</li>
              <li><strong>When:</strong> ${whenNice}</li>
              <li><strong>Where:</strong> ${location} (${mode})</li>
            </ul>
            <p>We’ve attached a calendar invite so you don’t miss it.</p>
            <p style="margin-top:16px">See you soon,<br/>Youth Wellbeing Team</p>
          </div>
        `;

        const msg = {
          to: email,
          from,
          replyTo,
          subject: `Subscribed: ${title}`,
          text: `You're subscribed to "${title}" hosted by ${host}. When: ${whenNice}. Where: ${location} (${mode}).`,
          html,
        };

        // Attach ICS if we have a date
        if (startISO) {
          const ics = await buildICS({
            title,
            host,
            startISO,
            endISO,
            location,
          });
          msg.attachments = [
            {
              content: Buffer.from(ics, "utf8").toString("base64"),
              filename: `Workshop-${title.replace(/\s+/g, "_")}.ics`,
              type: "text/calendar",
              disposition: "attachment",
            },
          ];
        }

        await sendgrid.send(msg);
        update[`emailed.${uid}`] = true;
        logger.info("Subscription email sent", { uid, to: email });
      } catch (err) {
        logger.error("Failed sending subscription email", {
          uid,
          error: err && err.message ? err.message : String(err),
        });
      }
    }

    if (Object.keys(update).length) {
      await db.doc(`workshops/${event.params.workshopId}`).update(update);
    }
  }
);

exports.onWorkshopParticipantsSync = onDocumentWritten(
  {
    region: "australia-southeast1",
    document: "workshops/{workshopId}",
    retry: true,
  },
  async (event) => {
    const after = event.data?.after?.data();
    if (!after) return;

    if (Array.isArray(after.attendees)) {
      const participantsCount = after.attendees.length;
      await db
        .doc(`workshops/${event.params.workshopId}`)
        .update({ participantsCount });
    }
  }
);

exports.onWorkshopRatingWrite = onDocumentWritten(
  {
    region: "australia-southeast1",
    document: "workshops/{workshopId}/ratings/{ratingId}",
    retry: true,
  },
  async (event) => {
    const { workshopId } = event.params;
    const ratingsRef = db
      .collection("workshops")
      .doc(workshopId)
      .collection("ratings");
    const qs = await ratingsRef.get();

    let ratingSum = 0;
    let ratingCount = 0;

    qs.forEach((snap) => {
      const data = snap.data() || {};
      // accept either "rating" or "value"
      const raw = data.rating ?? data.value;
      const v = Number(raw);
      // only count valid 1..5 values
      if (Number.isFinite(v) && v >= 1 && v <= 5) {
        ratingSum += v;
        ratingCount += 1;
      }
    });

    const ratingAvg = ratingCount > 0 ? ratingSum / ratingCount : 0;
    await db
      .doc(`workshops/${workshopId}`)
      .update({ ratingSum, ratingCount, ratingAvg });
  }
);

// lowercased fields for efficient search
exports.onWorkshopCanonicalize = onDocumentWritten(
  {
    region: "australia-southeast1",
    document: "workshops/{workshopId}",
    retry: true,
  },
  async (event) => {
    const after = event.data?.after?.data();
    if (!after) return;

    const patch = {};
    const tl = (after.title || "").toString().trim().toLowerCase();
    const hl = (after.hostName || "").toString().trim().toLowerCase();
    const ml = (after.mode || "").toString().trim().toLowerCase();
    const tags = Array.isArray(after.tags) ? after.tags : [];
    const tgl = tags.map((t) => String(t).toLowerCase());

    if (after.titleLower !== tl) patch.titleLower = tl;
    if (after.hostNameLower !== hl) patch.hostNameLower = hl;
    if (after.modeLower !== ml) patch.modeLower = ml;

    const sameTags =
      Array.isArray(after.tagsLower) &&
      after.tagsLower.length === tgl.length &&
      after.tagsLower.every((x, i) => x === tgl[i]);

    if (!sameTags) patch.tagsLower = tgl;

    if (Object.keys(patch).length) {
      await db.doc(`workshops/${event.params.workshopId}`).update(patch);
    }
  }
);

// Server-side list with sort/search/pagination
exports.listWorkshops = onCall(
  { region: "australia-southeast1" },
  async (request) => {
    try {
      const payload = request.data || {};
      const pageSize = Math.min(Number(payload.pageSize ?? 10), 50);
      const uiSortBy = String(payload.sortBy ?? "date");
      const sortDir = String(payload.sortDir ?? "asc");
      const filters = payload.filters || {};
      const pageCursor = payload.pageCursor || null;

      const db = admin.firestore();
      let q = db.collection("workshops");

      // Prefix filter helper
      const strPrefix = (field, value) => {
        const v = String(value || "")
          .trim()
          .toLowerCase();
        if (!v) return false;
        q = q.where(field, ">=", v).where(field, "<=", v + "\uf8ff");
        return true;
      };

      // Apply filters
      const hasTitleRange = filters.title
        ? strPrefix("titleLower", filters.title)
        : false;
      const hasHostRange =
        !hasTitleRange && filters.hostName
          ? strPrefix("hostNameLower", filters.hostName)
          : false;

      if (filters.mode)
        q = q.where("modeLower", "==", String(filters.mode).toLowerCase());
      if (filters.tag)
        q = q.where(
          "tagsLower",
          "array-contains",
          String(filters.tag).toLowerCase()
        );

      // Firestore rule: if a range is used, first orderBy must be on that field
      let effectiveSortBy = uiSortBy;
      if (hasTitleRange) effectiveSortBy = "titleLower";
      else if (hasHostRange) effectiveSortBy = "hostNameLower";

      // Single orderBy only
      q = q.orderBy(effectiveSortBy, sortDir === "desc" ? "desc" : "asc");

      // Cursor
      if (pageCursor) {
        try {
          const decoded = JSON.parse(
            Buffer.from(String(pageCursor), "base64").toString("utf8")
          );
          q = q.startAfter(decoded);
        } catch (_) {}
      }

      const snap = await q.limit(pageSize).get();
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

      // global contains
      const global = String(filters.global || "").toLowerCase();
      const items = global
        ? docs.filter((r) => {
            const hay = [
              r.title || "",
              r.hostName || "",
              r.mode || "",
              r.summary || "",
              ...(Array.isArray(r.tags) ? r.tags : []),
            ]
              .join(" ")
              .toLowerCase();
            return hay.includes(global);
          })
        : docs;

      let nextCursor = null;
      const last = snap.docs[snap.docs.length - 1];
      if (last) {
        let sortValue = last.get(effectiveSortBy);
        if (sortValue === undefined || sortValue === null) {
          sortValue = typeof sortValue === "number" ? 0 : "";
        }
        nextCursor = Buffer.from(JSON.stringify(sortValue), "utf8").toString(
          "base64"
        );
      }

      return { items, nextCursor };
    } catch (err) {
      logger.error("listWorkshops failed", {
        error: err?.message || String(err),
      });
      throw new Error(err?.message || "INTERNAL");
    }
  }
);

// CORS-safe Geocoding proxy
exports.geocode = onRequest(
  {
    region: "australia-southeast1",
    secrets: [NOMINATIM_EMAIL],
    cors: false,
    timeoutSeconds: 10,
  },
  async (req, res) => {
    const ALLOWED_ORIGINS = new Set([
      "http://localhost:5173",
      "https://youth-wellbeing-48d40.web.app/location",
    ]);

    const origin = req.headers.origin || "";
    const allowOrigin = ALLOWED_ORIGINS.has(origin)
      ? origin
      : "http://localhost:5173";

    // Preflight
    if (req.method === "OPTIONS") {
      res.set({
        "Access-Control-Allow-Origin": allowOrigin,
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        Vary: "Origin",
      });
      res.status(204).send("");
      return;
    }

    // Only GET
    if (req.method !== "GET") {
      res.set({ "Access-Control-Allow-Origin": allowOrigin, Vary: "Origin" });
      res.status(405).json({ error: "Method Not Allowed" });
      return;
    }

    try {
      // Basic input hardening
      const clamp = (q) =>
        String(q || "")
          .replace(/[^\w\s,\-.'()]/g, " ")
          .trim()
          .slice(0, 80);

      const q = clamp(req.query.q);
      if (!q) {
        res.set({ "Access-Control-Allow-Origin": allowOrigin, Vary: "Origin" });
        res.status(200).json([]);
        return;
      }

      const email = NOMINATIM_EMAIL.value() || "";
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("q", q);
      url.searchParams.set("format", "jsonv2");
      url.searchParams.set("addressdetails", "1");
      url.searchParams.set("limit", "7");
      if (email) url.searchParams.set("email", email);

      const r = await fetch(url.toString(), {
        headers: {
          Accept: "application/json",
          "User-Agent": `YouthWellbeingApp/1.0 ${email}`.trim(),
        },
        // simple timeout guard
        signal: AbortSignal.timeout(8000),
      });

      let out = [];
      if (r.ok) {
        const data = await r.json();
        out = Array.isArray(data)
          ? data.map((d) => ({
              id: d.place_id,
              name: String(d.display_name || "").slice(0, 140),
              lat: Number(d.lat),
              lon: Number(d.lon),
            }))
          : [];
      }

      res.set({
        "Access-Control-Allow-Origin": allowOrigin,
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Cache-Control": "private, max-age=60",
        Vary: "Origin",
      });
      res.status(200).json(out);
    } catch (err) {
      res.set({ "Access-Control-Allow-Origin": allowOrigin, Vary: "Origin" });
      res.status(200).json([]);
    }
  }
);

// Metrics API helpers
const ALLOWED_ORIGINS_METRICS = new Set([
  "http://localhost:5173",
  "https://youth-wellbeing-48d40.web.app",
]);

function corsAllow(req, res) {
  const origin = req.headers.origin || "";
  const allowOrigin = ALLOWED_ORIGINS_METRICS.has(origin)
    ? origin
    : "http://localhost:5173";

  if (req.method === "OPTIONS") {
    res.set({
      "Access-Control-Allow-Origin": allowOrigin,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin",
    });
    res.status(204).send("");
    return false;
  }

  res.set({
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "public, max-age=60",
    Vary: "Origin",
  });
  return true;
}

function clampInt(v, { min = 1, max = 365, def = 30 } = {}) {
  const n = parseInt(v, 10);
  if (Number.isNaN(n)) return def;
  return Math.max(min, Math.min(max, n));
}

// Robust date getter from your workshop docs
function getWorkshopDateISO(w) {
  // prefer explicit ISO
  if (w?.startAtISO && !Number.isNaN(Date.parse(w.startAtISO)))
    return new Date(w.startAtISO).toISOString();
  // or generic 'date'
  if (w?.date && !Number.isNaN(Date.parse(w.date)))
    return new Date(w.date).toISOString();
  return null;
}

// Truncate to YYYY-MM-DD
function dayKey(iso) {
  try {
    return new Date(iso).toISOString().slice(0, 10);
  } catch {
    return null;
  }
}

exports.attendanceTrend = onRequest(
  { region: "australia-southeast1", cors: false, timeoutSeconds: 30 },
  async (req, res) => {
    if (!corsAllow(req, res)) return;
    if (req.method !== "GET")
      return res.status(405).json({ ok: false, error: "Method Not Allowed" });

    try {
      const days = clampInt(req.query.days, { min: 1, max: 365, def: 30 });
      const since = new Date();
      since.setDate(since.getDate() - days);

      const snap = await db.collection("workshops").get();
      const map = new Map();

      for (const d of snap.docs) {
        const w = d.data();
        const iso = getWorkshopDateISO(w);
        if (!iso) continue;
        const dt = new Date(iso);
        if (dt < since) continue;

        const key = dayKey(iso);
        const count = Array.isArray(w?.attendees)
          ? w.attendees.length
          : w?.participantsCount || 0;
        map.set(key, (map.get(key) || 0) + count);
      }

      const series = Array.from(map.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, value]) => ({ date, value }));

      return res
        .status(200)
        .json({ ok: true, data: { series, windowDays: days } });
    } catch (e) {
      return res
        .status(500)
        .json({ ok: false, error: e?.message || "INTERNAL" });
    }
  }
);

exports.tagPopularity = onRequest(
  { region: "australia-southeast1", cors: false, timeoutSeconds: 30 },
  async (req, res) => {
    if (!corsAllow(req, res)) return;
    if (req.method !== "GET")
      return res.status(405).json({ ok: false, error: "Method Not Allowed" });

    try {
      const snap = await db.collection("workshops").get();
      const counts = new Map();

      for (const d of snap.docs) {
        const tags = Array.isArray(d.get("tags")) ? d.get("tags") : [];
        for (const t of tags) {
          const key = String(t || "")
            .trim()
            .toLowerCase();
          if (!key) continue;
          counts.set(key, (counts.get(key) || 0) + 1);
        }
      }

      const items = Array.from(counts.entries())
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 12);

      return res.status(200).json({ ok: true, data: { items } });
    } catch (e) {
      return res
        .status(500)
        .json({ ok: false, error: e?.message || "INTERNAL" });
    }
  }
);

// Ratings trend: daily average + 7d rolling mean (last N days)
exports.ratingsTrend = onRequest(
  { region: "australia-southeast1", cors: false, timeoutSeconds: 30 },
  async (req, res) => {
    if (!corsAllow(req, res)) return;
    if (req.method !== "GET")
      return res.status(405).json({ ok: false, error: "Method Not Allowed" });

    try {
      const days = clampInt(req.query.days, { min: 1, max: 365, def: 90 });
      const since = new Date();
      since.setDate(since.getDate() - days);

      const workshops = await db.collection("workshops").get();
      const dayMap = new Map(); // date -> {sum, count}

      for (const wDoc of workshops.docs) {
        const ratingsCol = db
          .collection("workshops")
          .doc(wDoc.id)
          .collection("ratings");
        const rSnap = await ratingsCol.get();
        rSnap.forEach((r) => {
          const rv = r.data() || {};
          const val = Number(rv.value); // your rating field is 'value'
          const ts = rv.updatedAt?.toDate
            ? rv.updatedAt.toDate()
            : rv.updatedAt
            ? new Date(rv.updatedAt)
            : null;
          if (!val || !ts || Number.isNaN(ts.getTime()) || ts < since) return;
          const key = ts.toISOString().slice(0, 10);
          const prev = dayMap.get(key) || { sum: 0, count: 0 };
          prev.sum += val;
          prev.count += 1;
          dayMap.set(key, prev);
        });
      }

      const base = Array.from(dayMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, obj]) => ({ date, avg: obj.sum / obj.count }));

      // 7-day rolling mean
      const k = 7;
      const series = base.map((row, i) => {
        const j0 = Math.max(0, i - k + 1);
        const slice = base.slice(j0, i + 1);
        const roll7 = slice.reduce((s, r) => s + r.avg, 0) / slice.length;
        return { date: row.date, avg: row.avg, roll7 };
      });

      return res
        .status(200)
        .json({ ok: true, data: { series, windowDays: days } });
    } catch (e) {
      return res
        .status(500)
        .json({ ok: false, error: e?.message || "INTERNAL" });
    }
  }
);

function isRelevant(prompt = "") {
  const p = prompt.toLowerCase();
  return (
    ALLOWED_TOPICS.some((t) => p.includes(t)) ||
    /workshop|dashboard|app|youth|counsell(or|ing)/i.test(p)
  );
}

exports.genaiChat = onCall(
  {
    region: "australia-southeast1",
    secrets: [GEMINI_API_KEY],
    timeoutSeconds: 30,
  },
  async (req) => {
    const { text, history = [] } = req.data || {};
    const auth = req.auth;
    if (!auth) return { error: "unauthenticated" };
    if (!text || typeof text !== "string" || text.trim().length < 2)
      return { error: "empty_prompt" };
    if (!isRelevant(text)) {
      return {
        refused: true,
        text: "I’m here just for youth wellbeing and this app’s features. Try a question about stress, anxiety, workshops, or using the site.",
      };
    }

    const systemInstruction = `
You are “Y-Wellbeing Assistant”, a friendly, non-clinical guide for a youth mental health app.
Scope: self-help tips, motivation, app guidance (workshops, profiles, safety resources).
Do NOT give clinical diagnoses or crisis advice. If user indicates risk, show crisis guidance.
Politely refuse topics outside youth wellbeing or this app.
Keep answers concise (≤200 words), actionable, and safe.
`;

    const turns = (history || [])
      .slice(-6)
      .map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
    const contents = [
      { role: "user", parts: [{ text: `SYSTEM:\n${systemInstruction}` }] },
      ...turns,
      { role: "user", parts: [{ text }] },
    ];

    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY.value());
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    try {
      const result = await model.generateContent({ contents });
      const textOut =
        result.response?.text?.() ||
        result.response?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "";
      return {
        text: textOut.trim() || "Sorry, I couldn't generate a response.",
      };
    } catch (err) {
      return {
        error: "model_error",
        text: "I couldn't answer that safely. Try a simpler wellbeing question.",
      };
    }
  }
);

async function getUserRole(uid) {
  const snap = await db.collection("users").doc(uid).get();
  return snap.exists ? snap.data().role || "" : "";
}

// List counsellors for dropdowns
exports.listCounsellors = onCall(
  { region: "australia-southeast1", timeoutSeconds: 30 },
  async (req) => {
    if (!req.auth) throw new Error("unauthenticated");
    const q = await db
      .collection("users")
      .where("role", "==", "counsellor")
      .get();
    return q.docs.map((d) => {
      const x = d.data() || {};
      return { uid: d.id, name: x.name || "", email: x.email || "" };
    });
  }
);

// Youth (or counsellor/admin) view of a user's appointments
exports.listAppointmentsForUser = onCall(
  { region: "australia-southeast1", timeoutSeconds: 30 },
  async (req) => {
    if (!req.auth) throw new Error("unauthenticated");
    const uid = req.data && req.data.uid;
    if (!uid) throw new Error("invalid_request");

    let allowed = req.auth.uid === uid;
    if (!allowed) {
      const role = await getUserRole(req.auth.uid);
      allowed = role === "counsellor" || role === "admin";
    }
    if (!allowed) throw new Error("permission_denied");

    const s1 = await db
      .collection("appointments")
      .where("createdByUid", "in", [uid])
      .get();

    const s2 = await db
      .collection("appointments")
      .where("attendeeUid", "in", [uid])
      .get();

    const combined = new Map();
    [...s1.docs, ...s2.docs].forEach((d) => {
      if (!combined.has(d.id)) combined.set(d.id, { id: d.id, ...d.data() });
    });
    const rows = Array.from(combined.values());

    rows.sort((a, b) => (a.startTS || 0) - (b.startTS || 0));
    return rows.map((a) => ({
      id: a.id,
      title: a.title || "Appointment",
      startTS: a.startTS || 0,
      endTS: a.endTS || 0,
      startISO: a.startISO || null,
      endISO: a.endISO || null,
      status: a.status || "pending",
      counsellorUid: a.counsellorUid || "",
      counsellorName: a.counsellorName || "",
      attendeeUid: a.attendeeUid || "",
      createdByUid: a.createdByUid || "",
    }));
  }
);

// Counsellor view of their schedule (and for counsellor calendar)
exports.listAppointmentsByCounsellor = onCall(
  { region: "australia-southeast1", timeoutSeconds: 30 },
  async (req) => {
    if (!req.auth) throw new Error("unauthenticated");
    const counsellorUid = req.data && req.data.uid;
    if (!counsellorUid) throw new Error("invalid_request");

    const role = await getUserRole(req.auth.uid);
    if (role !== "counsellor" && role !== "admin")
      throw new Error("permission_denied");

    const q = await db
      .collection("appointments")
      .where("counsellorUid", "==", counsellorUid)
      .get();
    const rows = q.docs.map((d) => ({ id: d.id, ...d.data() }));
    rows.sort((a, b) => (a.startTS || 0) - (b.startTS || 0));
    return rows.map((a) => ({
      id: a.id,
      title: a.title || "Appointment",
      startTS: a.startTS || 0,
      endTS: a.endTS || 0,
      startISO: a.startISO || null,
      endISO: a.endISO || null,
      status: a.status || "pending",
      attendeeUid: a.attendeeUid || "",
      createdByUid: a.createdByUid || "",
    }));
  }
);

// Counsellor approves / rejects a booking
exports.updateAppointmentStatus = onCall(
  { region: "australia-southeast1", timeoutSeconds: 30 },
  async (req) => {
    if (!req.auth) throw new Error("unauthenticated");
    const { id, status } = req.data || {};
    if (!id || !["confirmed", "cancelled"].includes(status))
      throw new Error("invalid_request");

    const ref = db.collection("appointments").doc(id);
    const snap = await ref.get();
    if (!snap.exists) throw new Error("not_found");

    const appt = snap.data();
    if (appt.counsellorUid !== req.auth.uid) {
      const role = await getUserRole(req.auth.uid);
      if (role !== "admin") throw new Error("permission_denied");
    }

    await ref.update({ status });
    return { success: true };
  }
);
