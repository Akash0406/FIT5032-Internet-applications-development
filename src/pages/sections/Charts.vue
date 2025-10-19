<script setup>
import { ref, onMounted, watch, nextTick, computed } from "vue";
import { useRouter } from "vue-router";
import {
  Chart,
  LineController,
  LineElement,
  BarController,
  BarElement,
  PointElement,
  LinearScale,
  TimeScale,
  CategoryScale,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import "chartjs-adapter-date-fns";
import zoomPlugin from "chartjs-plugin-zoom";

import {
  fetchAttendance,
  fetchRatings,
  fetchTags,
} from "@/services/metricsService";

Chart.register(
  LineController,
  LineElement,
  BarController,
  BarElement,
  PointElement,
  LinearScale,
  TimeScale,
  CategoryScale,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  zoomPlugin
);

const router = useRouter();

const props = defineProps({
  /** "api" | "mock" */
  source: { type: String, default: "api" },
  /** optional: show per-chart provenance badges (LIVE/MOCK). Off by default; we'll enable on /api-docs only. */
  showProvenance: { type: Boolean, default: false },
  daysAttendance: { type: Number, default: 30 },
  daysRatings: { type: Number, default: 90 },
  height: { type: Number, default: 320 },
});

const loading = ref(false);
const notice = ref("");
const att = ref({ series: [] });
const rat = ref({ series: [] });
const tags = ref({ items: [] });

/** Per-chart provenance determined from service */
const attSource = ref("LIVE");
const ratSource = ref("LIVE");
const tagSource = ref("LIVE");

/** Overall indicator: LIVE if all live, MOCK if all mock, MIXED otherwise */
const overallSource = computed(() => {
  const s = [attSource.value, ratSource.value, tagSource.value];
  const allLive = s.every((x) => x === "LIVE");
  const allMock = s.every((x) => x === "MOCK");
  if (allLive) return "LIVE";
  if (allMock) return "MOCK";
  return "MIXED";
});

let attChart, ratChart, tagChart;

/*  Chart Config Helpers  */
function makeLineConfig(labels, datasets, title) {
  return {
    type: "line",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        title: { display: true, text: title },
        legend: { display: true },
        tooltip: { enabled: true },
        zoom: {
          zoom: {
            wheel: { enabled: true },
            pinch: { enabled: true },
            mode: "x",
          },
          pan: { enabled: true, mode: "x" },
        },
      },
      scales: {
        x: { type: "time", time: { unit: "day" } },
        y: { beginAtZero: true },
      },
    },
  };
}

function makeBarConfig(labels, values, title) {
  return {
    type: "bar",
    data: { labels, datasets: [{ label: "Count", data: values }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: { display: true, text: title },
        legend: { display: false },
        tooltip: { enabled: true },
      },
      scales: { y: { beginAtZero: true, precision: 0 } },
    },
  };
}

/*  Load (independent per-endpoint for per-chart fallback)  */
async function load() {
  loading.value = true;
  notice.value = "";
  let anyFallback = false;

  const forceMock = props.source !== "api";

  // attendance
  try {
    const d = await fetchAttendance(props.daysAttendance, forceMock);
    att.value = d;
    attSource.value = d.__source || (forceMock ? "MOCK" : "LIVE");
    if (attSource.value === "MOCK" && !forceMock) anyFallback = true;
  } catch {
    // last resort
    att.value = { series: [] };
    attSource.value = "MOCK";
    anyFallback = true;
  }

  // ratings
  try {
    const d = await fetchRatings(props.daysRatings, forceMock);
    rat.value = d;
    ratSource.value = d.__source || (forceMock ? "MOCK" : "LIVE");
    if (ratSource.value === "MOCK" && !forceMock) anyFallback = true;
  } catch {
    rat.value = { series: [] };
    ratSource.value = "MOCK";
    anyFallback = true;
  }

  // tags
  try {
    const d = await fetchTags(forceMock);
    tags.value = d;
    tagSource.value = d.__source || (forceMock ? "MOCK" : "LIVE");
    if (tagSource.value === "MOCK" && !forceMock) anyFallback = true;
  } catch {
    tags.value = { items: [] };
    tagSource.value = "MOCK";
    anyFallback = true;
  }

  if (anyFallback) {
    notice.value = "Some metrics used mock data due to live API issues.";
  }

  loading.value = false;
  await nextTick();
  renderCharts();
}

/*  Chart Renderers  */
function destroyCharts() {
  attChart?.destroy();
  ratChart?.destroy();
  tagChart?.destroy();
  attChart = ratChart = tagChart = null;
}

function renderCharts() {
  destroyCharts();

  const attLabels = att.value.series.map((s) => s.date);
  const attValues = att.value.series.map((s) => s.value);
  const ratLabels = rat.value.series.map((s) => s.date);
  const ratAvg = rat.value.series.map((s) => s.avg);
  const ratRoll = rat.value.series.map((s) => s.roll7);
  const tagLabels = tags.value.items.map((s) => s.tag);
  const tagCounts = tags.value.items.map((s) => s.count);

  const attCanvas = document.getElementById("attChart");
  const ratCanvas = document.getElementById("ratChart");
  const tagCanvas = document.getElementById("tagChart");

  [attCanvas, ratCanvas, tagCanvas].forEach((c) => {
    if (c) {
      c.width = c.clientWidth;
      c.height = props.height;
    }
  });

  if (attCanvas && attLabels.length) {
    attChart = new Chart(
      attCanvas,
      makeLineConfig(
        attLabels,
        [
          {
            label: "Attendees per day",
            data: attValues,
            tension: 0.3,
            pointRadius: 2,
          },
        ],
        "Workshop Attendance Trend"
      )
    );
  }

  if (ratCanvas && ratLabels.length) {
    const cfg = makeLineConfig(
      ratLabels,
      [
        { label: "Avg rating", data: ratAvg, tension: 0.3, pointRadius: 2 },
        {
          label: "7d rolling avg",
          data: ratRoll,
          borderDash: [6, 4],
          tension: 0.3,
          pointRadius: 0,
        },
      ],
      "Ratings Trend & 7-day Average"
    );
    cfg.options.scales.y.min = 1;
    cfg.options.scales.y.max = 5;
    ratChart = new Chart(ratCanvas, cfg);
  }

  if (tagCanvas && tagLabels.length) {
    tagChart = new Chart(
      tagCanvas,
      makeBarConfig(tagLabels, tagCounts, "Top Tags")
    );
  }
}

onMounted(load);
watch(() => [props.source, props.daysAttendance, props.daysRatings], load);
</script>

<template>
  <section
    class="container my-4 charts-section"
    aria-labelledby="metrics-heading"
  >
    <header class="d-flex justify-content-between align-items-center mb-3">
      <h2 id="metrics-heading" class="h4 mb-0 text-primary fw-semibold">
        Metrics Dashboard
      </h2>

      <div
        class="d-flex flex-wrap gap-2 align-items-center"
        role="toolbar"
        aria-label="Chart actions"
      >
        <button
          class="btn btn-outline-secondary btn-sm"
          :disabled="loading"
          @click="load"
          aria-label="Refresh chart data"
        >
          <span v-if="!loading">Refresh</span>
          <span
            v-else
            class="spinner-border spinner-border-sm"
            aria-hidden="true"
          ></span>
        </button>

        <button
          class="btn btn-outline-info btn-sm"
          @click="router.push('/api-docs')"
          aria-label="View API documentation"
        >
          Source: API
        </button>

        <span
          class="badge rounded-pill"
          :class="
            overallSource === 'LIVE'
              ? 'text-bg-success'
              : overallSource === 'MOCK'
              ? 'text-bg-secondary'
              : 'text-bg-warning'
          "
          role="status"
          aria-live="polite"
          :aria-label="`Overall data source is ${overallSource}`"
        >
          {{ overallSource }}
        </span>
      </div>
    </header>

    <p
      v-if="notice"
      class="alert alert-warning py-2 my-2"
      role="alert"
      aria-live="assertive"
    >
      {{ notice }}
    </p>

    <div class="row g-4" aria-label="Charts overview">
      <!-- Attendance -->
      <div class="col-12 col-lg-6">
        <article
          class="card shadow-sm chart-card"
          aria-label="Workshop attendance chart"
        >
          <div
            class="card-header d-flex justify-content-between align-items-center py-2"
          >
            <span class="small fw-semibold">Workshop Attendance Trend</span>
            <span
              v-if="showProvenance"
              class="badge rounded-pill"
              :class="
                attSource === 'LIVE' ? 'text-bg-success' : 'text-bg-secondary'
              "
              :aria-label="`Attendance source ${attSource}`"
            >
              {{ attSource }}
            </span>
          </div>
          <div class="card-body chart-container">
            <canvas
              id="attChart"
              aria-label="Workshop Attendance Trend Chart"
              role="img"
            ></canvas>
          </div>
        </article>
      </div>

      <!-- Ratings -->
      <div class="col-12 col-lg-6">
        <article
          class="card shadow-sm chart-card"
          aria-label="Ratings trend chart"
        >
          <div
            class="card-header d-flex justify-content-between align-items-center py-2"
          >
            <span class="small fw-semibold">Ratings Trend & 7-day Average</span>
            <span
              v-if="showProvenance"
              class="badge rounded-pill"
              :class="
                ratSource === 'LIVE' ? 'text-bg-success' : 'text-bg-secondary'
              "
              :aria-label="`Ratings source ${ratSource}`"
            >
              {{ ratSource }}
            </span>
          </div>
          <div class="card-body chart-container">
            <canvas
              id="ratChart"
              aria-label="Ratings Trend Chart"
              role="img"
            ></canvas>
          </div>
        </article>
      </div>

      <!-- Tags -->
      <div class="col-12">
        <article class="card shadow-sm chart-card" aria-label="Top tags chart">
          <div
            class="card-header d-flex justify-content-between align-items-center py-2"
          >
            <span class="small fw-semibold">Top Tags</span>
            <span
              v-if="showProvenance"
              class="badge rounded-pill"
              :class="
                tagSource === 'LIVE' ? 'text-bg-success' : 'text-bg-secondary'
              "
              :aria-label="`Tags source ${tagSource}`"
            >
              {{ tagSource }}
            </span>
          </div>
          <div class="card-body chart-container">
            <canvas
              id="tagChart"
              aria-label="Top Tags Chart"
              role="img"
            ></canvas>
          </div>
        </article>
      </div>
    </div>

    <footer class="mt-3 text-muted small" aria-label="Chart usage instructions">
      <p>
        Tip: <kbd>Scroll</kbd> or <kbd>pinch</kbd> to zoom the time axis. Use
        <kbd>Shift + Drag</kbd> to pan horizontally.
      </p>
    </footer>
  </section>
</template>

<style scoped>
.charts-section {
  overflow: hidden;
  background: #fff;
  border-radius: 1rem;
  padding: 1rem;
}
.chart-card {
  border-radius: 0.75rem;
  transition: transform 0.15s ease, box-shadow 0.2s ease;
}
.chart-card:hover,
.chart-card:focus-within {
  transform: translateY(-3px);
  box-shadow: 0 0.75rem 1.5rem rgba(0, 0, 0, 0.08);
}
.chart-container {
  position: relative;
  height: 320px;
  max-width: 100%;
  overflow: hidden;
}
canvas {
  width: 100% !important;
  height: 100% !important;
  display: block;
}
:focus-visible {
  outline: 3px solid #0d6efd;
  outline-offset: 2px;
  border-radius: 4px;
}
</style>
