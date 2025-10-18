<template>
  <div class="container-fluid py-3">
    <div class="row g-3">
      <!-- Controls -->
      <div class="col-12 col-lg-4">
        <div class="card shadow-sm">
          <div class="card-body">
            <h2 class="h5 mb-3">🗺️ Find & Navigate</h2>

            <!-- Search A -->
            <label class="form-label">Start (A)</label>
            <input
              v-model="qA"
              @input="onType('A')"
              type="text"
              class="form-control"
              placeholder="e.g. Monash Clayton, Melbourne"
              inputmode="search"
              aria-label="Search for start location"
            />
            <ul v-if="showListA" class="list-group small mt-1">
              <li
                v-for="it in resultsA"
                :key="it.id"
                class="list-group-item list-group-item-action"
                role="button"
                @click="pickPlace('A', it)"
              >
                {{ it.name }}
              </li>
            </ul>

            <!-- Search B -->
            <label class="form-label mt-3">Destination (B)</label>
            <input
              v-model="qB"
              @input="onType('B')"
              type="text"
              class="form-control"
              placeholder="e.g. Royal Melbourne Hospital"
              inputmode="search"
              aria-label="Search for destination"
            />
            <ul v-if="showListB" class="list-group small mt-1">
              <li
                v-for="it in resultsB"
                :key="it.id"
                class="list-group-item list-group-item-action"
                role="button"
                @click="pickPlace('B', it)"
              >
                {{ it.name }}
              </li>
            </ul>

            <div class="d-flex gap-2 mt-3 flex-wrap">
              <button
                class="btn btn-primary btn-sm"
                :disabled="!A || !B"
                @click="routeAB"
              >
                Get Route A → B
              </button>
              <button
                class="btn btn-outline-secondary btn-sm"
                @click="useMyLocation('A')"
              >
                Use My Location for A
              </button>
              <button
                class="btn btn-outline-secondary btn-sm"
                :disabled="!A"
                @click="centerOn(A)"
              >
                Center on A
              </button>
              <button
                class="btn btn-outline-secondary btn-sm"
                :disabled="!B"
                @click="centerOn(B)"
              >
                Center on B
              </button>
              <button
                class="btn btn-outline-danger btn-sm ms-auto"
                @click="clearAll"
              >
                Clear
              </button>
            </div>

            <hr class="my-4" />

            <!-- Trip info -->
            <div v-if="trip">
              <h3 class="h6">Trip Information</h3>
              <p class="mb-2">
                Distance:
                <strong>{{ (trip.distance / 1000).toFixed(2) }} km</strong
                ><br />
                Duration: <strong>{{ prettyDuration(trip.duration) }}</strong>
              </p>
              <details class="small">
                <summary class="mb-1">Turn-by-turn steps</summary>
                <ol class="ps-3">
                  <li v-for="(s, i) in trip.steps" :key="i">
                    {{ s.instruction }} — {{ s.distance.toFixed(0) }} m
                  </li>
                </ol>
              </details>
            </div>

            <!-- Nearby support -->
            <hr class="my-4" />
            <h3 class="h6">Nearby Support Services</h3>
            <p class="small text-muted mb-1">
              From local dataset; filtered by distance from A (or map center if
              A not set).
            </p>
            <div class="d-flex align-items-center gap-2">
              <label class="form-label mb-0">Radius (km)</label>
              <input
                type="range"
                class="form-range"
                min="1"
                max="30"
                v-model.number="radiusKm"
              />
              <span class="badge bg-light text-dark">{{ radiusKm }} km</span>
            </div>
            <ul class="list-group small">
              <li
                v-for="p in nearbyServices"
                :key="p.id"
                class="list-group-item d-flex justify-content-between align-items-center"
              >
                <div>
                  <strong>{{ p.name }}</strong>
                  <div class="text-muted">{{ p.address }}</div>
                </div>
                <button
                  class="btn btn-outline-primary btn-sm"
                  @click="flyToPoi(p)"
                >
                  Show
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- Map -->
      <div class="col-12 col-lg-8">
        <div class="card shadow-sm">
          <div class="card-body p-0">
            <div id="map" style="height: 70vh; min-height: 420px"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
// Vue + Leaflet map page with:
// 1) Place search (Nominatim), 2) A→B routing (OSRM), 3) Nearby services (local dataset)

import { ref, computed, onMounted } from "vue";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Services
import { geocode, routeBetween, haversineKm } from "@/services/geoService";

// Fix Leaflet default icon paths (so markers show up with Vite)
import iconUrl from "leaflet/dist/images/marker-icon.png?url";
import icon2xUrl from "leaflet/dist/images/marker-icon-2x.png?url";
import shadowUrl from "leaflet/dist/images/marker-shadow.png?url";
const DefaultIcon = L.icon({
  iconUrl,
  iconRetinaUrl: icon2xUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

// --- State ---
const map = ref(null);
const tileLayer = ref(null);
const A = ref(null); // { name, lat, lon, marker }
const B = ref(null);
const qA = ref("");
const qB = ref("");
const resultsA = ref([]);
const resultsB = ref([]);
const showListA = ref(false);
const showListB = ref(false);
const routeLayer = ref(null);
const trip = ref(null);
const radiusKm = ref(10);

// A tiny local dataset (dynamic data from JS structure)
const SUPPORT_SERVICES = [
  {
    id: "mh1",
    name: "Headspace Dandenong",
    lat: -37.985,
    lon: 145.215,
    address: "211 Lonsdale St, Dandenong VIC",
  },
  {
    id: "mh2",
    name: "Lifeline Melbourne (office)",
    lat: -37.8136,
    lon: 144.9631,
    address: "CBD VIC",
  },
  {
    id: "mh3",
    name: "Monash Health – Youth Services",
    lat: -37.922,
    lon: 145.126,
    address: "Clayton VIC",
  },
  {
    id: "mh4",
    name: "Orygen Youth Health",
    lat: -37.792,
    lon: 144.89,
    address: "Footscray VIC",
  },
];

const nearbyServices = computed(() => {
  const center = A.value || (map.value ? toPt(map.value.getCenter()) : null);
  if (!center) return [];
  return SUPPORT_SERVICES.map((p) => ({
    ...p,
    distKm: haversineKm(center, { lat: p.lat, lon: p.lon }),
  }))
    .filter((p) => p.distKm <= radiusKm.value)
    .sort((a, b) => a.distKm - b.distKm);
});

// --- Helpers ---
function toPt(latlng) {
  return { lat: latlng.lat, lon: latlng.lng };
}
function prettyDuration(sec) {
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} hr ${m % 60} min`;
}
function clearMarkers() {
  [A, B].forEach((refPt) => {
    if (refPt.value?.marker) {
      refPt.value.marker.remove();
      refPt.value.marker = null;
    }
  });
}
function clearRoute() {
  if (routeLayer.value) {
    routeLayer.value.remove();
    routeLayer.value = null;
  }
  trip.value = null;
}
function clearAll() {
  qA.value = qB.value = "";
  resultsA.value = resultsB.value = [];
  showListA.value = showListB.value = false;
  clearRoute();
  clearMarkers();
  A.value = null;
  B.value = null;
}

// --- Autocomplete (debounced) ---
let tA, tB;
function onType(which) {
  const q = which === "A" ? qA.value : qB.value;
  const showList = which === "A" ? showListA : showListB;
  const results = which === "A" ? resultsA : resultsB;

  showList.value = !!q.trim();
  results.value = [];

  const doSearch = async () => {
    try {
      const r = await geocode(q);
      results.value = r;
    } catch (e) {
      results.value = [];
    }
  };
  clearTimeout(which === "A" ? tA : tB);
  which === "A"
    ? (tA = setTimeout(doSearch, 350))
    : (tB = setTimeout(doSearch, 350));
}

function setMarker(which, place, color = which === "A" ? "blue" : "red") {
  const refPt = which === "A" ? A : B;
  if (refPt.value?.marker) refPt.value.marker.remove();

  const marker = L.marker([place.lat, place.lon], {
    title: place.name,
  }).bindPopup(`<strong>${escapeHtml(place.name)}</strong>`);
  marker.addTo(map.value);

  refPt.value = { ...place, marker };
}

function escapeHtml(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[
        c
      ])
  );
}

function pickPlace(which, it) {
  (which === "A" ? qA : qB).value = it.name;
  (which === "A" ? showListA : showListB).value = false;
  setMarker(which, it);
  map.value.setView([it.lat, it.lon], 14);
}

async function useMyLocation(which) {
  if (!navigator.geolocation) return alert("Geolocation not supported.");
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      const it = {
        name: "My Location",
        lat: latitude,
        lon: longitude,
        id: "me",
      };
      (which === "A" ? qA : qB).value = it.name;
      setMarker(which, it);
      map.value.setView([it.lat, it.lon], 14);
    },
    () => alert("Unable to get your location.")
  );
}

function centerOn(place) {
  map.value.setView([place.lat, place.lon], 14);
}

async function routeAB() {
  if (!A.value || !B.value) return;
  clearRoute();
  try {
    const r = await routeBetween(A.value, B.value);
    trip.value = r;

    routeLayer.value = L.geoJSON(r.geometry, {
      style: { weight: 5, opacity: 0.9 },
    }).addTo(map.value);

    const bounds = routeLayer.value.getBounds();
    map.value.fitBounds(bounds, { padding: [30, 30] });
  } catch (e) {
    alert("Could not compute route. Try different points.");
  }
}

function flyToPoi(p) {
  map.value.flyTo([p.lat, p.lon], 15);
  // add a quick marker flash
  const m = L.circleMarker([p.lat, p.lon], { radius: 10, weight: 2 });
  m.addTo(map.value);
  setTimeout(() => m.remove(), 1200);
}

// --- Map init ---
onMounted(() => {
  map.value = L.map("map");
  // OpenStreetMap tiles via default leaflet provider (no key)
  tileLayer.value = L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
      attribution: "&copy; OpenStreetMap contributors",
    }
  ).addTo(map.value);

  // Start in Melbourne region to match your timezone/user base
  map.value.setView([-37.8136, 144.9631], 11);

  // Click to set A or B if empty (nice UX)
  map.value.on("click", (e) => {
    const pt = {
      id: Date.now(),
      name: `Pinned (${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)})`,
      lat: e.latlng.lat,
      lon: e.latlng.lng,
    };
    if (!A.value) {
      qA.value = pt.name;
      setMarker("A", pt);
    } else if (!B.value) {
      qB.value = pt.name;
      setMarker("B", pt);
    } else {
      // if both set, move B
      qB.value = pt.name;
      setMarker("B", pt);
    }
  });

  // Render support service markers
  SUPPORT_SERVICES.forEach((p) => {
    const mk = L.marker([p.lat, p.lon]).bindPopup(
      `<strong>${escapeHtml(p.name)}</strong><br/>${escapeHtml(p.address)}`
    );
    mk.addTo(map.value);
  });
});
</script>

<style scoped>
/* Keep suggestion list above map on small screens */
.list-group {
  z-index: 1000;
  position: relative;
}
</style>
