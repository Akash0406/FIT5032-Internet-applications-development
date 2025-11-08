const OSRM_BASE = "https://router.project-osrm.org";
const GEOCODE_URL = import.meta.env.VITE_GEOCODE_URL || "";

function clampText(q) {
  return String(q || "")
    .replace(/[^\w\s,\-.'()]/g, " ")
    .trim()
    .slice(0, 80);
}

function withTimeout(promise, ms = 8000) {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => reject(new Error("Request timed out")), ms);
    promise
      .then((v) => {
        clearTimeout(id);
        resolve(v);
      })
      .catch((e) => {
        clearTimeout(id);
        reject(e);
      });
  });
}

// Geocoding (search by text) via your Cloud Function proxy
export async function geocode(query) {
  const q = clampText(query);
  if (!q) return [];
  if (!GEOCODE_URL) {
    console.warn("VITE_GEOCODE_URL is not set; returning empty results.");
    return [];
  }
  const url = new URL(GEOCODE_URL);
  url.searchParams.set("q", q);

  const res = await withTimeout(
    fetch(url.toString(), { headers: { Accept: "application/json" } })
  );
  if (!res.ok) return [];
  return await res.json();
}

export async function routeBetween(a, b) {
  const coords = `${a.lon},${a.lat};${b.lon},${b.lat}`;
  const url = new URL(`${OSRM_BASE}/route/v1/driving/${coords}`);
  url.searchParams.set("overview", "full");
  url.searchParams.set("geometries", "geojson");
  url.searchParams.set("steps", "true");
  url.searchParams.set("alternatives", "false");

  const res = await withTimeout(
    fetch(url.toString(), { headers: { Accept: "application/json" } }),
    10000
  );
  if (!res.ok) throw new Error("Routing failed");
  const data = await res.json();
  if (!data?.routes?.length) throw new Error("No routes found");
  const r = data.routes[0];

  const steps = [];
  r.legs.forEach((leg) => {
    leg.steps.forEach((s) => {
      steps.push({
        instruction: String(s.maneuver.instruction || s.name || "").slice(
          0,
          120
        ),
        distance: s.distance,
        duration: s.duration,
      });
    });
  });

  return {
    distance: r.distance,
    duration: r.duration,
    geometry: r.geometry,
    steps,
  };
}

export function haversineKm(a, b) {
  const toRad = (x) => (x * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
