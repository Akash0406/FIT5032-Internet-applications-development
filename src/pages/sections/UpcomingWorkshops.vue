<template>
  <section id="upcoming" class="py-5">
    <div class="container">
      <div class="d-flex align-items-end justify-content-between mb-3">
        <h2 class="h3 mb-0">Upcoming Workshops</h2>
        <RouterLink class="btn btn-sm btn-outline-secondary" to="/workshops"
          >View all</RouterLink
        >
      </div>
      <p class="text-muted mb-4">Hand-picked sessions happening soon.</p>

      <div v-if="loading" class="text-center py-4">
        <div class="spinner-border"></div>
      </div>
      <div v-else-if="error" class="alert alert-danger">{{ error }}</div>

      <div v-else class="row g-4">
        <div v-for="w in topN" :key="w.id" class="col-12 col-md-6 col-lg-4">
          <div class="card h-100 shadow-sm">
            <div class="card-body">
              <div class="d-flex align-items-center mb-2">
                <span class="badge bg-primary me-2">{{
                  dateLabel(w.date)
                }}</span>
                <span class="text-muted small">{{ w.mode }}</span>
              </div>
              <h3 class="h5 mb-1">{{ w.title }}</h3>
              <p class="text-muted mb-3">{{ w.summary }}</p>
              <ul class="list-inline small text-muted mb-3">
                <li v-for="t in w.tags || []" :key="t" class="list-inline-item">
                  #{{ t }}
                </li>
              </ul>
              <RouterLink class="btn btn-sm btn-primary" to="/workshops"
                >Register</RouterLink
              >
            </div>
          </div>
        </div>

        <div v-if="topN.length === 0" class="col-12">
          <div class="alert alert-info mb-0">
            No upcoming workshops right now.
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="py-5 border-top">
    <div class="container">
      <div class="d-flex align-items-end justify-content-between mb-3">
        <h2 class="h3 mb-0">All Workshops (Upcoming &amp; Past)</h2>
        <div class="text-muted small">Page {{ page }}</div>
      </div>
      <p class="text-muted mb-4">
        Sort by any column, search globally or by individual column. Results are
        returned from the server in
        <strong>10 per page</strong>.
      </p>

      <div v-if="tblError" class="alert alert-danger mb-3">{{ tblError }}</div>

      <div class="card shadow-sm mb-3">
        <div class="card-body">
          <div class="row g-2 align-items-end">
            <div class="col-12 col-md-6">
              <label class="form-label" for="globalSearch"
                >Search (all columns)</label
              >
              <input
                id="globalSearch"
                class="form-control"
                v-model="globalQuery"
                autocomplete="off"
                placeholder="Search workshops, hosts, mode, tags…"
              />
            </div>
            <div class="col-12 col-md-6 text-md-end">
              <button
                class="btn btn-outline-secondary mt-3 mt-md-0"
                @click="clearFilters"
                :disabled="tblLoading"
              >
                Clear filters
              </button>
            </div>
          </div>

          <!-- Per-column filters -->
          <div class="row g-2 mt-3">
            <div class="col-12 col-md-3">
              <label class="form-label" for="titleFilter"
                >Filter by Title</label
              >
              <input
                id="titleFilter"
                class="form-control"
                v-model="filters.title"
                autocomplete="off"
                placeholder="e.g., Mindfulness"
              />
            </div>
            <div class="col-12 col-md-3">
              <label class="form-label" for="hostFilter">Filter by Host</label>
              <input
                id="hostFilter"
                class="form-control"
                v-model="filters.hostName"
                autocomplete="off"
                placeholder="e.g., Dr Patel"
              />
            </div>
            <div class="col-12 col-md-3">
              <label class="form-label" for="modeFilter">Filter by Mode</label>
              <input
                id="modeFilter"
                class="form-control"
                v-model="filters.mode"
                autocomplete="off"
                placeholder="online / in-person"
              />
            </div>
            <div class="col-12 col-md-3">
              <label class="form-label" for="tagFilter">Filter by Tag</label>
              <input
                id="tagFilter"
                class="form-control"
                v-model="filters.tag"
                autocomplete="off"
                placeholder="e.g., anxiety"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div class="card shadow-sm">
        <div class="table-responsive">
          <table
            class="table table-hover align-middle mb-0"
            :aria-busy="tblLoading"
          >
            <thead class="table-light">
              <tr>
                <th scope="col">
                  <button
                    class="btn btn-link p-0 text-decoration-none"
                    @click="setSort('titleLower')"
                  >
                    Workshop
                    <span v-if="sortBy === 'titleLower'"
                      >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                    >
                  </button>
                </th>
                <th scope="col" class="d-none d-md-table-cell">
                  <button
                    class="btn btn-link p-0 text-decoration-none"
                    @click="setSort('hostNameLower')"
                  >
                    Hosted By
                    <span v-if="sortBy === 'hostNameLower'"
                      >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                    >
                  </button>
                </th>
                <th scope="col">
                  <button
                    class="btn btn-link p-0 text-decoration-none"
                    @click="setSort('date')"
                  >
                    Date &amp; Time
                    <span v-if="sortBy === 'date'"
                      >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                    >
                  </button>
                </th>
                <th scope="col" class="d-none d-lg-table-cell">
                  <button
                    class="btn btn-link p-0 text-decoration-none"
                    @click="setSort('modeLower')"
                  >
                    Mode
                    <span v-if="sortBy === 'modeLower'"
                      >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                    >
                  </button>
                </th>
                <th scope="col" class="text-end">
                  <button
                    class="btn btn-link p-0 text-decoration-none"
                    @click="setSort('participantsCount')"
                  >
                    Participants
                    <span v-if="sortBy === 'participantsCount'"
                      >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                    >
                  </button>
                </th>
                <th scope="col" class="text-end d-none d-lg-table-cell">
                  <button
                    class="btn btn-link p-0 text-decoration-none"
                    @click="setSort('capacity')"
                  >
                    Capacity
                    <span v-if="sortBy === 'capacity'"
                      >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                    >
                  </button>
                </th>
                <th scope="col" class="text-end">
                  <button
                    class="btn btn-link p-0 text-decoration-none"
                    @click="setSort('ratingAvg')"
                  >
                    Rating
                    <span v-if="sortBy === 'ratingAvg'"
                      >• {{ sortDir === "asc" ? "↑" : "↓" }}</span
                    >
                  </button>
                </th>
                <th scope="col" class="d-none d-xl-table-cell">Tags</th>
                <th scope="col" class="text-center">Type</th>
              </tr>
            </thead>

            <tbody v-if="tblLoading">
              <tr>
                <td :colspan="9" class="text-center py-4">
                  <div
                    class="spinner-border"
                    role="status"
                    aria-label="Loading results"
                  ></div>
                </td>
              </tr>
            </tbody>

            <!-- Data rows -->
            <tbody v-else>
              <tr v-for="r in paged" :key="r.id">
                <td>
                  <div class="fw-semibold">{{ r.title }}</div>
                  <div class="small text-muted d-lg-none">
                    Host: {{ r.hostName || "—" }}
                  </div>
                </td>
                <td class="d-none d-md-table-cell">{{ r.hostName || "—" }}</td>
                <td>{{ fmtDate(r.date || r.dateISO) || "—" }}</td>
                <td class="d-none d-lg-table-cell">
                  <span class="badge text-bg-secondary text-uppercase">{{
                    r.mode || "—"
                  }}</span>
                </td>
                <td class="text-end">
                  {{
                    r.participantsCount ??
                    (Array.isArray(r.attendees) ? r.attendees.length : 0)
                  }}
                </td>
                <td class="text-end d-none d-lg-table-cell">
                  {{ r.capacity ?? 0 }}
                </td>
                <td class="text-end">
                  <span v-if="(r.ratingCount ?? 0) > 0 || r.ratingAvg">
                    {{
                      (
                        r.ratingAvg ??
                        avgRating(r.ratingSum ?? 0, r.ratingCount ?? 0)
                      ).toFixed(1)
                    }}
                    <span class="text-muted">/ 5</span>
                  </span>
                  <span v-else class="text-muted">No ratings</span>
                </td>
                <td class="d-none d-xl-table-cell">
                  <span
                    v-if="r.tags?.length"
                    class="d-inline-flex flex-wrap gap-1"
                  >
                    <span
                      v-for="t in r.tags"
                      :key="t"
                      class="badge text-bg-light border"
                      >{{ t }}</span
                    >
                  </span>
                  <span v-else class="text-muted">—</span>
                </td>
                <td class="text-center">
                  <span
                    class="badge"
                    :class="
                      isUpcoming(r.date || r.dateISO)
                        ? 'text-bg-success'
                        : 'text-bg-warning'
                    "
                  >
                    {{ isUpcoming(r.date || r.dateISO) ? "Upcoming" : "Past" }}
                  </span>
                </td>
              </tr>

              <tr v-if="!paged.length">
                <td colspan="9" class="text-center py-4 text-muted">
                  No workshops match your filters.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div
          class="d-flex justify-content-between align-items-center p-3 border-top"
        >
          <div class="d-flex align-items-center gap-2">
            <button
              class="btn btn-outline-success"
              :disabled="exporting || tblLoading"
              @click="exportCsv"
              aria-label="Export table to CSV"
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
              :disabled="page <= 1 || tblLoading"
              @click="prevPage()"
              aria-label="Previous page"
            >
              ‹
            </button>
            <button
              class="btn btn-outline-secondary"
              :disabled="!nextCursor || tblLoading"
              @click="nextPage()"
              aria-label="Next page"
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { RouterLink } from "vue-router";
import {
  getAllWorkshops,
  fetchWorkshopsPage,
} from "@/services/workshopService";
const exporting = ref(false);

const props = defineProps({ limit: { type: Number, default: 3 } });

const loading = ref(true);
const error = ref("");
const items = ref([]);

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const all = await getAllWorkshops();
    const now = new Date();
    items.value = all
      .filter((w) => new Date(w.date) >= now)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, props.limit);
  } catch (e) {
    error.value = "Could not load workshops.";
  } finally {
    loading.value = false;
  }
}

const topN = computed(() => items.value);

function dateLabel(iso) {
  const d = new Date(iso);
  const opts = {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };
  return d.toLocaleString(undefined, opts);
}

const tblLoading = ref(true);
const tblError = ref("");
const page = ref(1);
const pageSize = 10;
const sortBy = ref("date");
const sortDir = ref("asc");
const globalQuery = ref("");

const filters = ref({ title: "", hostName: "", mode: "", tag: "" });

// server paging
const paged = ref([]);
const nextCursor = ref(null);
const cursorStack = [];

// helpers
const fmtDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};
const isUpcoming = (iso) =>
  iso ? new Date(iso).getTime() >= Date.now() : false;
const avgRating = (sum, count) => (count > 0 ? sum / count : 0);

// debounce helper
function debounce(fn, delay = 300) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}
const refreshTableDebounced = debounce(
  () => loadTablePage({ reset: true }),
  250
);

// load one page from Cloud Function
async function loadTablePage({ reset = false } = {}) {
  try {
    tblLoading.value = true;
    if (reset) {
      page.value = 1;
      nextCursor.value = null;
      cursorStack.length = 0;
    }

    const { items, nextCursor: nc } = await fetchWorkshopsPage({
      pageSize,
      pageCursor: page.value === 1 ? null : nextCursor.value,
      sortBy: sortBy.value,
      sortDir: sortDir.value,
      filters: {
        title: filters.value.title,
        hostName: filters.value.hostName,
        mode: filters.value.mode,
        tag: filters.value.tag,
        global: globalQuery.value,
      },
    });

    paged.value = items || [];
    if (reset) {
      nextCursor.value = nc || null;
    } else {
      cursorStack.push(nextCursor.value);
      nextCursor.value = nc || null;
    }
    tblError.value = "";
  } catch (e) {
    console.log(e);
    tblError.value = "Failed to load table.";
  } finally {
    tblLoading.value = false;
  }
}

// handlers
function setSort(key) {
  if (sortBy.value === key) {
    sortDir.value = sortDir.value === "asc" ? "desc" : "asc";
  } else {
    sortBy.value = key;
    sortDir.value = "asc";
  }
  refreshTableDebounced();
}

function clearFilters() {
  globalQuery.value = "";
  filters.value.title = "";
  filters.value.hostName = "";
  filters.value.mode = "";
  filters.value.tag = "";
  refreshTableDebounced();
}

// pagination
function nextPage() {
  if (!nextCursor.value || tblLoading.value) return;
  page.value += 1;
  loadTablePage({ reset: false });
}
function prevPage() {
  if (page.value <= 1 || tblLoading.value) return;
  page.value = 1;
  loadTablePage({ reset: true });
}

watch([globalQuery, () => filters.value], () => refreshTableDebounced(), {
  deep: true,
});
watch([sortBy, sortDir], () => refreshTableDebounced());

onMounted(() => {
  load();
  loadTablePage({ reset: true });
});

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
    const header = [
      "Workshop",
      "Hosted By",
      "Date & Time",
      "Mode",
      "Participants",
      "Capacity",
      "Rating",
      "Tags",
      "Type",
    ];

    const rows = [];
    let cursor = null;
    let guard = 0;
    do {
      const { items, nextCursor: nc } = await fetchWorkshopsPage({
        pageSize: 50,
        pageCursor: cursor,
        sortBy: sortBy.value,
        sortDir: sortDir.value,
        filters: {
          title: filters.value.title,
          hostName: filters.value.hostName,
          mode: filters.value.mode,
          tag: filters.value.tag,
          global: globalQuery.value,
        },
      });

      (items || []).forEach((r) => {
        const dateStr = fmtDate(r.date || r.dateISO) || "";
        const participants =
          r.participantsCount ??
          (Array.isArray(r.attendees) ? r.attendees.length : 0);
        const rating =
          r.ratingAvg ?? avgRating(r.ratingSum ?? 0, r.ratingCount ?? 0);
        const tags = Array.isArray(r.tags) ? r.tags.join(" ") : "";
        const type = isUpcoming(r.date || r.dateISO) ? "Upcoming" : "Past";

        rows.push([
          r.title || "",
          r.hostName || "",
          dateStr,
          (r.mode || "").toUpperCase(),
          participants,
          r.capacity ?? 0,
          rating ? rating.toFixed(1) : "",
          tags,
          type,
        ]);
      });

      cursor = nc || null;
      guard++;
    } while (cursor && guard < 200);

    const csv = toCsv([header, ...rows]);

    // BOM helps Excel open UTF-8 correctly
    const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "workshops.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (e) {
    console.error(e);
    tblError.value = "Export failed.";
  } finally {
    exporting.value = false;
  }
}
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
