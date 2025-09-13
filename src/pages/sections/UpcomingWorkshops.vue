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

      <div class="row g-4">
        <div v-for="w in topThree" :key="w.id" class="col-12 col-md-6 col-lg-4">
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
                <li v-for="t in w.tags" :key="t" class="list-inline-item">
                  #{{ t }}
                </li>
              </ul>
              <RouterLink class="btn btn-sm btn-primary" to="/workshops"
                >Register</RouterLink
              >
            </div>
          </div>
        </div>
      </div>

      <div v-if="topThree.length === 0" class="alert alert-info mt-3">
        No upcoming workshops right now.
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from "vue";

// selects and formats the next three workshops
const props = defineProps({
  items: {
    type: Array,
    default: () => [
      {
        id: "w1",
        title: "Managing Exam Stress",
        date: "2025-10-03T10:00:00+10:00",
        mode: "Online",
        tags: ["stress", "study"],
        summary: "Tools to handle exam pressure and build balance.",
      },
      {
        id: "w2",
        title: "Mindfulness 101",
        date: "2025-10-07T17:30:00+10:00",
        mode: "In-person",
        tags: ["mindfulness"],
        summary: "Simple practices for daily calm and focus.",
      },
      {
        id: "w3",
        title: "Anxiety Skills Lab",
        date: "2025-10-15T16:00:00+10:00",
        mode: "Online",
        tags: ["anxiety"],
        summary: "Practical techniques for anxious moments.",
      },
      {
        id: "w4",
        title: "Building Resilience",
        date: "2025-11-02T15:00:00+10:00",
        mode: "In-person",
        tags: ["resilience"],
        summary: "Grow resilience with realistic routines.",
      },
    ],
  },
});

const topThree = computed(() => {
  const now = new Date();
  return props.items
    .filter((w) => new Date(w.date) >= now)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 3);
});

function dateLabel(iso) {
  const d = new Date(iso);
  const opts = { weekday: "short", month: "short", day: "numeric" };
  return d.toLocaleDateString(undefined, opts);
}
</script>
