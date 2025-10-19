const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { defineSecret } = require("firebase-functions/params");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const sendgrid = require("@sendgrid/mail");
const { createEvent } = require("ics");
const { DateTime } = require("luxon");
const { onRequest, onCall } = require("firebase-functions/v2/https");
const fetch = (...args) =>
  import("node-fetch").then(({ default: f }) => f(...args));

admin.initializeApp();
const db = admin.firestore();

// Secrets
const SG_KEY = defineSecret("SENDGRID_API_KEY");
const SG_FROM = defineSecret("SENDGRID_FROM");
const SG_REPLY = defineSecret("SENDGRID_REPLY_TO");
const NOMINATIM_EMAIL = defineSecret("NOMINATIM_EMAIL");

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
        console.log(user, email, name);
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
    qs.forEach((d) => {
      const v = Number(d.get("value") ?? 0);
      if (!Number.isNaN(v)) {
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
