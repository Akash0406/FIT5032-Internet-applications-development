<template>
  <section class="py-5 border-top">
    <div class="container">
      <div class="d-flex align-items-end justify-content-between mb-3">
        <h2 class="h3 mb-0">Review and Ratings</h2>
        <div class="text-muted small">Page {{ page }}</div>
      </div>

      <div v-if="loading" class="text-center py-4">
        <div class="spinner-border"></div>
      </div>
      <div v-else-if="error" class="alert alert-danger">{{ error }}</div>

      <div v-else>
        <!-- Toolbar (always mounted) -->
        <div class="card shadow-sm mb-3">
          <div class="card-body">
            <div class="row g-2 align-items-end">
              <div class="col-12 col-lg-6">
                <label class="form-label" for="globalSearch"
                  >Search (all columns)</label
                >
                <input
                  id="globalSearch"
                  class="form-control"
                  v-model="globalQuery"
                  autocomplete="off"
                  placeholder="Search id, patient, review, rating, date…"
                />
              </div>
              <div class="col-12 col-lg-6 text-lg-end">
                <button
                  class="btn btn-outline-secondary mt-3 mt-lg-0"
                  @click="clearFilters"
                >
                  Clear filters
                </button>
              </div>
            </div>

            <div class="row g-2 mt-3">
              <div class="col-12 col-md-3">
                <label class="form-label" for="nameFilter"
                  >Filter by Patient</label
                >
                <input
                  id="nameFilter"
                  class="form-control"
                  v-model="filters.patient_name"
                  autocomplete="off"
                  placeholder="e.g., Eldon"
                />
              </div>
              <div class="col-12 col-md-3">
                <label class="form-label" for="reviewFilter"
                  >Filter by Review</label
                >
                <input
                  id="reviewFilter"
                  class="form-control"
                  v-model="filters.review"
                  autocomplete="off"
                  placeholder="keywords in review…"
                />
              </div>
              <div class="col-6 col-md-3">
                <label class="form-label" for="ratingMin">Min Rating</label>
                <input
                  id="ratingMin"
                  type="number"
                  min="0"
                  max="5"
                  step="1"
                  class="form-control"
                  v-model.number="filters.ratingMin"
                  placeholder="0..5"
                />
              </div>
              <div class="col-6 col-md-3">
                <label class="form-label" for="dateFilter"
                  >Filter by Date</label
                >
                <input
                  id="dateFilter"
                  class="form-control"
                  v-model="filters.date"
                  autocomplete="off"
                  placeholder="e.g., 10/2025 or 10/16/2025"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Table -->
        <div class="card shadow-sm">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th scope="col">
                    <button
                      class="btn btn-link p-0 text-decoration-none"
                      @click="setSort('id')"
                    >
                      id
                      <span v-if="sortBy === 'id'"
                        >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                      >
                    </button>
                  </th>
                  <th scope="col">
                    <button
                      class="btn btn-link p-0 text-decoration-none"
                      @click="setSort('patient_name')"
                    >
                      patient_name
                      <span v-if="sortBy === 'patient_name'"
                        >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                      >
                    </button>
                  </th>
                  <th scope="col" class="w-50">
                    <button
                      class="btn btn-link p-0 text-decoration-none"
                      @click="setSort('review')"
                    >
                      review
                      <span v-if="sortBy === 'review'"
                        >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                      >
                    </button>
                  </th>
                  <th scope="col" class="text-end">
                    <button
                      class="btn btn-link p-0 text-decoration-none"
                      @click="setSort('rating')"
                    >
                      rating
                      <span v-if="sortBy === 'rating'"
                        >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                      >
                    </button>
                  </th>
                  <th scope="col">
                    <button
                      class="btn btn-link p-0 text-decoration-none"
                      @click="setSort('date')"
                    >
                      date
                      <span v-if="sortBy === 'date'"
                        >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                      >
                    </button>
                  </th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="r in paged" :key="r.__rowId">
                  <td>{{ r.id }}</td>
                  <td class="fw-semibold">{{ r.patient_name }}</td>
                  <td class="text-muted">{{ r.review }}</td>
                  <td class="text-end">{{ r.rating }}</td>
                  <td>{{ r.date }}</td>
                </tr>
                <tr v-if="!paged.length">
                  <td colspan="5" class="text-center py-4 text-muted">
                    No records match your filters.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Export + Pagination -->
          <div
            class="d-flex justify-content-between align-items-center p-3 border-top"
          >
            <div class="d-flex align-items-center gap-2">
              <button
                class="btn btn-outline-success"
                :disabled="exporting"
                @click="exportCsv"
              >
                {{ exporting ? "Exporting…" : "Export CSV" }}
              </button>
              <div class="small text-muted">
                Showing 10 per page • Page {{ page }}
              </div>
            </div>
            <div class="btn-group">
              <button
                class="btn btn-outline-secondary"
                :disabled="page <= 1"
                @click="page--"
                aria-label="Previous page"
              >
                ‹
              </button>
              <button
                class="btn btn-outline-secondary"
                :disabled="page >= totalPages"
                @click="page++"
                aria-label="Next page"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
// CSV Showcase table
import { ref, computed, onMounted, watch } from "vue";
// Vite: ?raw imports the file content as a string
import csvText from "@/assets/mock/MOCK_DATA.csv?raw";

// --- state ---
const loading = ref(true);
const error = ref("");
const rows = ref([]); // full dataset after parsing

// table controls
const page = ref(1);
const pageSize = 10;
const sortBy = ref("id"); // id | patient_name | review | rating | date
const sortDir = ref("asc"); // asc | desc
const globalQuery = ref("");

const filters = ref({
  patient_name: "",
  review: "",
  ratingMin: null, // number | null
  date: "", // substring match (e.g., "10/2025" or exact "10/16/2025")
});

const exporting = ref(false);

// --- CSV parsing (robust enough for quotes/commas/newlines) ---
function parseCSV(text) {
  const out = [];
  let field = "",
    row = [],
    inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i],
      n = text[i + 1];
    if (inQuotes) {
      if (c === '"' && n === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        field += c;
      }
    } else {
      if (c === '"') {
        inQuotes = true;
      } else if (c === ",") {
        row.push(field);
        field = "";
      } else if (c === "\n") {
        row.push(field);
        out.push(row);
        row = [];
        field = "";
      } else if (c === "\r") {
        /* swallow CR (CRLF) */
      } else {
        field += c;
      }
    }
  }
  if (field.length || row.length) {
    row.push(field);
    out.push(row);
  }
  return out;
}

function coerceRow(obj) {
  // convert rating to number; keep others as is
  const r = { ...obj };
  r.rating = Number(r.rating ?? 0);
  r.id = isNaN(Number(r.id)) ? obj.id : Number(r.id);
  // for stable v-for keys
  r.__rowId = `${r.id}-${Math.random().toString(36).slice(2, 8)}`;
  return r;
}

async function loadCsv() {
  try {
    loading.value = true;
    error.value = "";
    const table = parseCSV(csvText);
    if (!table.length) {
      rows.value = [];
      return;
    }
    const header = table[0].map((h) => h.trim());
    const body = table.slice(1);
    const mapped = body
      .filter((arr) => arr.some((x) => x !== "")) // skip blank lines
      .map((arr) => {
        const obj = {};
        header.forEach((h, i) => {
          obj[h] = arr[i] ?? "";
        });
        return coerceRow(obj);
      });
    rows.value = mapped;
  } catch (e) {
    error.value = "Could not load CSV.";
    console.error(e);
  } finally {
    loading.value = false;
  }
}

// --- filtering (global + per-column) ---
const filtered = computed(() => {
  const g = globalQuery.value.trim().toLowerCase();
  const f = {
    patient_name: filters.value.patient_name.trim().toLowerCase(),
    review: filters.value.review.trim().toLowerCase(),
    date: filters.value.date.trim().toLowerCase(),
    ratingMin: filters.value.ratingMin,
  };

  return rows.value.filter((r) => {
    const hay = [r.id, r.patient_name, r.review, r.rating, r.date]
      .join(" ")
      .toLowerCase();
    const gOk = !g || hay.includes(g);

    const nameOk =
      !f.patient_name ||
      String(r.patient_name).toLowerCase().includes(f.patient_name);
    const reviewOk =
      !f.review || String(r.review).toLowerCase().includes(f.review);
    const dateOk = !f.date || String(r.date).toLowerCase().includes(f.date);
    const ratingOk = f.ratingMin == null || r.rating >= Number(f.ratingMin);

    return gOk && nameOk && reviewOk && dateOk && ratingOk;
  });
});

// --- sorting ---
const sorted = computed(() => {
  const dir = sortDir.value === "asc" ? 1 : -1;
  const key = sortBy.value;
  return [...filtered.value].sort((a, b) => {
    let av = a[key],
      bv = b[key];
    if (key === "patient_name" || key === "review" || key === "date") {
      av = String(av || "").toLowerCase();
      bv = String(bv || "").toLowerCase();
    } else if (key === "rating" || key === "id") {
      av = Number(av || 0);
      bv = Number(bv || 0);
    }
    if (av < bv) return -1 * dir;
    if (av > bv) return 1 * dir;
    return 0;
  });
});

// --- pagination ---
const total = computed(() => sorted.value.length);
const totalPages = computed(() =>
  Math.max(1, Math.ceil(total.value / pageSize))
);
const paged = computed(() => {
  if (page.value > totalPages.value) page.value = totalPages.value;
  const start = (page.value - 1) * pageSize;
  return sorted.value.slice(start, start + pageSize);
});

// --- interactions ---
function setSort(k) {
  if (sortBy.value === k) {
    sortDir.value = sortDir.value === "asc" ? "desc" : "asc";
  } else {
    sortBy.value = k;
    sortDir.value = "asc";
  }
  page.value = 1;
}
function clearFilters() {
  globalQuery.value = "";
  filters.value.patient_name = "";
  filters.value.review = "";
  filters.value.ratingMin = null;
  filters.value.date = "";
  page.value = 1;
}

// --- CSV export (current filtered + sorted set, all pages) ---
function escapeCsv(val) {
  if (val === null || val === undefined) return "";
  const s = String(val);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function toCsv(rows) {
  return rows.map((r) => r.map(escapeCsv).join(",")).join("\n");
}

async function exportCsv() {
  if (exporting.value) return;
  exporting.value = true;
  try {
    const header = ["id", "patient_name", "review", "rating", "date"];
    const data = sorted.value.map((r) => [
      r.id,
      r.patient_name,
      r.review,
      r.rating,
      r.date,
    ]);
    const csv = toCsv([header, ...data]);
    const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "reviews_export.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } finally {
    exporting.value = false;
  }
}

// load on mount
onMounted(loadCsv);

// keep to first page when filters change
watch(
  [globalQuery, () => filters.value],
  () => {
    page.value = 1;
  },
  { deep: true }
);
</script>

<style scoped>
th .btn-link {
  color: inherit;
}
th .btn-link:hover {
  text-decoration: underline;
}
@media (max-width: 576px) {
  .table td,
  .table th {
    white-space: nowrap;
  }
}
</style>
