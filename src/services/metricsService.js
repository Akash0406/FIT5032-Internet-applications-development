import Papa from "papaparse";

const BASE = (import.meta.env.VITE_API_BASE || "").replace(/\/$/, "");

async function httpGet(url) {
  const res = await fetch(url, { credentials: "omit" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || "Bad response");
  return json.data;
}

// CSV -> [{id,patient_name,review,rating,date}]
async function readMockCSV() {
  const url = new URL("/src/assets/mock/MOCK_DATA.csv", window.location.origin);
  const text = await fetch(url).then((r) => r.text());
  const parsed = Papa.parse(text, { header: true, dynamicTyping: true });
  return parsed.data.filter((r) => r && r.date && r.rating != null);
}

export async function fetchAttendance(days = 30, useMock = false) {
  if (!useMock && BASE) {
    try {
      return await httpGet(`${BASE}/attendanceTrend?days=${days}`);
    } catch (_) {}
  }
  // Mock: group CSV ratings by day count as "engagement" proxy
  const rows = await readMockCSV();
  const byDay = new Map();
  for (const r of rows) {
    const key = new Date(r.date).toISOString().slice(0, 10);
    byDay.set(key, (byDay.get(key) || 0) + 1);
  }
  const series = Array.from(byDay.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-days)
    .map(([date, value]) => ({ date, value }));
  return { series, windowDays: days };
}

export async function fetchRatings(days = 90, useMock = false) {
  if (!useMock && BASE) {
    try {
      return await httpGet(`${BASE}/ratingsTrend?days=${days}`);
    } catch (_) {}
  }
  const rows = await readMockCSV();
  // avg rating per day + 7d roll
  const map = new Map();
  for (const r of rows) {
    const key = new Date(r.date).toISOString().slice(0, 10);
    const obj = map.get(key) || { sum: 0, count: 0 };
    obj.sum += Number(r.rating) || 0;
    obj.count += 1;
    map.set(key, obj);
  }
  const base = Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, o]) => ({ date, avg: o.sum / Math.max(1, o.count) }));
  const k = 7;
  const series = base
    .map((row, i) => {
      const j0 = Math.max(0, i - k + 1);
      const slice = base.slice(j0, i + 1);
      const roll7 = slice.reduce((s, x) => s + x.avg, 0) / slice.length;
      return { date: row.date, avg: row.avg, roll7 };
    })
    .slice(-days);
  return { series, windowDays: days };
}

export async function fetchTags(useMock = false) {
  if (!useMock && BASE) {
    try {
      return await httpGet(`${BASE}/tagPopularity`);
    } catch (_) {}
  }
  const rows = await readMockCSV();
  // derive "tags" from review keywords for mock (very rough)
  const tally = new Map();
  const pick = [
    "stress",
    "anxiety",
    "sleep",
    "study",
    "mindfulness",
    "depression",
  ];
  for (const r of rows) {
    const text = String(r.review || "").toLowerCase();
    for (const t of pick) {
      if (text.includes(t)) tally.set(t, (tally.get(t) || 0) + 1);
    }
  }
  const items = Array.from(tally.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
  return { items };
}
