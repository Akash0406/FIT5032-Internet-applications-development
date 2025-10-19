<script setup>
import { ref, computed } from "vue";
import ChartsSection from "@/pages/sections/Charts.vue";

const BASE = (import.meta.env.VITE_API_BASE || "").replace(/\/$/, "");
const fmt = (obj) => JSON.stringify(obj, null, 2);

const mode = ref("api");
const active = ref(null);
const daysAttendance = ref(30);
const daysRatings = ref(90);

const result = ref("");
const status = ref("");
const loading = ref(false);
const errorMsg = ref("");

const attendanceUrl = computed(() =>
  BASE
    ? `${BASE}/attendanceTrend?days=${encodeURIComponent(daysAttendance.value)}`
    : ""
);
const ratingsUrl = computed(() =>
  BASE
    ? `${BASE}/ratingsTrend?days=${encodeURIComponent(daysRatings.value)}`
    : ""
);
const tagsUrl = computed(() => (BASE ? `${BASE}/tagPopularity` : ""));

const curlAttendance = computed(() => `curl "${attendanceUrl.value}"`);
const curlRatings = computed(() => `curl "${ratingsUrl.value}"`);
const curlTags = computed(() => `curl "${tagsUrl.value}"`);

async function tryFetch(kind) {
  active.value = kind;
  loading.value = true;
  errorMsg.value = "";
  result.value = "";
  status.value = "";

  const url =
    kind === "attendance"
      ? attendanceUrl.value
      : kind === "ratings"
      ? ratingsUrl.value
      : tagsUrl.value;

  if (!BASE) {
    loading.value = false;
    errorMsg.value =
      "VITE_API_BASE is not set. Create .env with VITE_API_BASE=https://<region>-<project>.cloudfunctions.net";
    return;
  }

  try {
    const r = await fetch(url, { credentials: "omit" });
    status.value = `HTTP ${r.status}${r.ok ? " OK" : ""}`;
    const text = await r.text();
    try {
      const json = JSON.parse(text);
      result.value = fmt(json);
    } catch {
      result.value = text;
    }
  } catch (e) {
    errorMsg.value =
      "Request failed (likely CORS or offline). The Charts module will fall back to mock data automatically.";
  } finally {
    loading.value = false;
  }
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(
      typeof text === "string" ? text : text.value
    );
  } catch {}
}
</script>

<template>
  <section class="container" aria-labelledby="api-docs-heading">
    <header class="d-flex align-items-center justify-content-between mb-3">
      <h1 id="api-docs-heading" class="h4 mb-0">Public Metrics API</h1>
      <span
        class="badge text-bg-light border"
        role="status"
        aria-live="polite"
        :title="BASE || 'Not configured'"
      >
        Base: {{ BASE || "— not set —" }}
      </span>
    </header>

    <p class="text-muted">
      Read-only endpoints for aggregated, non-PII analytics. All are
      <strong>GET</strong> and respond with <code>{ ok, data }</code>.
    </p>

    <!-- Mode toggle (affects only the embedded charts preview) -->
    <div class="card mb-3">
      <div class="card-body d-flex align-items-center gap-3">
        <span class="fw-semibold">Preview charts data mode:</span>
        <div class="btn-group" role="group" aria-label="Data mode">
          <input
            type="radio"
            class="btn-check"
            name="mode"
            id="m-live"
            value="api"
            v-model="mode"
          />
          <label class="btn btn-outline-success btn-sm" for="m-live"
            >Live</label
          >

          <input
            type="radio"
            class="btn-check"
            name="mode"
            id="m-mock"
            value="mock"
            v-model="mode"
          />
          <label class="btn btn-outline-secondary btn-sm" for="m-mock"
            >Mock</label
          >
        </div>
        <small class="text-muted"
          >This toggle only affects the preview below.</small
        >
      </div>
    </div>

    <!-- Embedded charts preview (reuses Charts.vue with per-chart provenance) -->
    <ChartsSection
      :source="mode"
      :days-attendance="daysAttendance"
      :days-ratings="daysRatings"
      :show-provenance="true"
    />

    <!-- Endpoint Table -->
    <div class="table-responsive my-4">
      <table class="table table-sm align-middle">
        <thead>
          <tr>
            <th scope="col">Endpoint</th>
            <th scope="col">Method</th>
            <th scope="col">Params</th>
            <th scope="col">Returns</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row"><code>/attendanceTrend</code></th>
            <td>GET</td>
            <td><code>days</code> (1–365, default 30)</td>
            <td><code>{ series:[{date, value}], windowDays }</code></td>
          </tr>
          <tr>
            <th scope="row"><code>/ratingsTrend</code></th>
            <td>GET</td>
            <td><code>days</code> (1–365, default 90)</td>
            <td><code>{ series:[{date, avg, roll7}], windowDays }</code></td>
          </tr>
          <tr>
            <th scope="row"><code>/tagPopularity</code></th>
            <td>GET</td>
            <td>—</td>
            <td><code>{ items:[{tag, count}] }</code></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Try it: Attendance -->
    <article class="card shadow-sm mb-3" aria-labelledby="att-heading">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h2 id="att-heading" class="h6 mb-0">1) Attendance Trend</h2>
          <div class="d-flex gap-2 align-items-center">
            <label class="form-label mb-0 small" for="days-att">Days</label>
            <input
              id="days-att"
              type="number"
              class="form-control form-control-sm"
              style="width: 90px"
              min="1"
              max="365"
              v-model.number="daysAttendance"
              aria-describedby="att-desc"
            />
            <button
              class="btn btn-sm btn-primary"
              :disabled="loading"
              @click="tryFetch('attendance')"
            >
              Try it
            </button>
          </div>
        </div>
        <p id="att-desc" class="text-muted small mb-2">
          URL: <code class="user-select-all">{{ attendanceUrl || "—" }}</code>
        </p>
        <div class="d-flex flex-wrap gap-2 mb-2">
          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="!attendanceUrl"
            @click="copy(curlAttendance)"
          >
            Copy cURL
          </button>
          <code class="small bg-light p-1 rounded user-select-all">{{
            curlAttendance
          }}</code>
        </div>
        <ResponseBlock
          :loading="loading && active === 'attendance'"
          :status="status"
          :error="errorMsg"
          :result="result"
        />
      </div>
    </article>

    <!-- Try it: Ratings -->
    <article class="card shadow-sm mb-3" aria-labelledby="rat-heading">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h2 id="rat-heading" class="h6 mb-0">2) Ratings Trend</h2>
          <div class="d-flex gap-2 align-items-center">
            <label class="form-label mb-0 small" for="days-rat">Days</label>
            <input
              id="days-rat"
              type="number"
              class="form-control form-control-sm"
              style="width: 90px"
              min="1"
              max="365"
              v-model.number="daysRatings"
              aria-describedby="rat-desc"
            />
            <button
              class="btn btn-sm btn-primary"
              :disabled="loading"
              @click="tryFetch('ratings')"
            >
              Try it
            </button>
          </div>
        </div>
        <p id="rat-desc" class="text-muted small mb-2">
          URL: <code class="user-select-all">{{ ratingsUrl || "—" }}</code>
        </p>
        <div class="d-flex flex-wrap gap-2 mb-2">
          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="!ratingsUrl"
            @click="copy(curlRatings)"
          >
            Copy cURL
          </button>
          <code class="small bg-light p-1 rounded user-select-all">{{
            curlRatings
          }}</code>
        </div>
        <ResponseBlock
          :loading="loading && active === 'ratings'"
          :status="status"
          :error="errorMsg"
          :result="result"
        />
      </div>
    </article>

    <!-- Try it: Tags -->
    <article class="card shadow-sm mb-4" aria-labelledby="tags-heading">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h2 id="tags-heading" class="h6 mb-0">3) Tag Popularity</h2>
          <button
            class="btn btn-sm btn-primary"
            :disabled="loading"
            @click="tryFetch('tags')"
          >
            Try it
          </button>
        </div>
        <p class="text-muted small mb-2">
          URL: <code class="user-select-all">{{ tagsUrl || "—" }}</code>
        </p>
        <div class="d-flex flex-wrap gap-2 mb-2">
          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="!tagsUrl"
            @click="copy(curlTags)"
          >
            Copy cURL
          </button>
          <code class="small bg-light p-1 rounded user-select-all">{{
            curlTags
          }}</code>
        </div>
        <ResponseBlock
          :loading="loading && active === 'tags'"
          :status="status"
          :error="errorMsg"
          :result="result"
        />
      </div>
    </article>

    <section aria-labelledby="sec-heading">
      <h2 id="sec-heading" class="h6 mb-2">Security & Limits</h2>
      <ul class="small text-muted">
        <li>
          Public read; aggregated data only. Do not store PII in the powering
          documents.
        </li>
        <li>
          Inputs validated and clamped to safe ranges (<code>days</code> →
          1–365) on the server.
        </li>
        <li>
          Responses include <code>Cache-Control: public, max-age=60</code>.
        </li>
        <li>For production, restrict CORS to your domain(s) only.</li>
      </ul>
    </section>
  </section>
</template>

<script>
export default {
  name: "ApiDocs",
  components: {
    ResponseBlock: {
      props: {
        loading: Boolean,
        status: String,
        error: String,
        result: String,
      },
      template: `
        <div class="response-block" role="region" aria-label="API response" aria-live="polite">
          <div v-if="loading" class="d-flex align-items-center gap-2 text-muted small">
            <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
            <span>Requesting…</span>
          </div>
          <p v-else-if="error" class="alert alert-warning py-2 small mb-2">{{ error }}</p>
          <div v-if="status" class="small text-muted mb-1">Status: {{ status }}</div>
          <pre class="bg-light p-2 rounded small overflow-auto" style="max-height: 320px;"><code>{{ result || '—' }}</code></pre>
        </div>
      `,
    },
  },
};
</script>

<style scoped>
.container {
  padding-top: 100px;
}
.response-block pre {
  white-space: pre-wrap;
  word-break: break-word;
}
code.user-select-all {
  user-select: all;
}
:focus-visible {
  outline: 3px solid #0d6efd;
  outline-offset: 2px;
  border-radius: 4px;
}
</style>
