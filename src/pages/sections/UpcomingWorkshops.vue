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
</template>

<script setup>
// loads next N upcoming workshops
import { ref, computed, onMounted } from "vue";
import { RouterLink } from "vue-router";
import { getAllWorkshops } from "@/services/workshopService";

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

onMounted(load);
</script>
