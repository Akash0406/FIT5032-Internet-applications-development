<template>
  <div class="container page-container">
    <div class="d-flex align-items-end justify-content-between mb-3">
      <h2 class="h4 mb-0">Workshops</h2>
      <RouterLink
        v-if="role === 'counsellor'"
        class="btn btn-sm btn-outline-primary"
        to="/dashboard"
        >Host from Dashboard</RouterLink
      >
    </div>
    <p class="text-muted">Browse upcoming sessions created by counsellors.</p>

    <div v-if="loading" class="py-4 text-center">
      <div class="spinner-border"></div>
    </div>

    <div v-else class="row g-4">
      <div v-for="w in workshops" :key="w.id" class="col-12 col-md-6 col-lg-4">
        <div class="card h-100 shadow-sm">
          <div class="card-body d-flex flex-column">
            <div class="d-flex align-items-center justify-content-between mb-1">
              <span class="badge bg-primary">{{ dateLabel(w.date) }}</span>
              <span class="badge bg-secondary">{{ w.mode }}</span>
            </div>
            <h3 class="h5 mb-1">{{ w.title }}</h3>
            <div class="text-muted small mb-2">
              Host: {{ w.hostName || "—" }}
            </div>
            <p class="text-muted small mb-3">{{ w.summary }}</p>
            <div class="small text-muted mb-2">
              <span v-for="t in w.tags || []" :key="t" class="me-2"
                >#{{ t }}</span
              >
            </div>

            <div class="d-flex align-items-center mb-2">
              <div class="me-2" aria-label="Average rating">
                <span v-for="i in 5" :key="i">{{
                  i <= roundedAvg(w) ? "★" : "☆"
                }}</span>
              </div>
              <small class="text-muted">({{ w.ratingCount || 0 }})</small>
            </div>

            <div class="small mb-3">
              <strong>Capacity:</strong>
              <span v-if="w.capacity && w.capacity > 0">
                {{ (w.attendees || []).length }} / {{ w.capacity }}
              </span>
              <span v-else>Unlimited</span>
            </div>

            <div class="mt-auto">
              <div v-if="role === 'youth'">
                <div class="d-flex gap-2">
                  <button
                    v-if="!isAttending(w)"
                    class="btn btn-primary btn-sm"
                    :disabled="atCapacity(w) || subbing[w.id]"
                    @click="subscribe(w)"
                  >
                    <span
                      v-if="subbing[w.id]"
                      class="spinner-border spinner-border-sm me-1"
                    ></span>
                    {{ atCapacity(w) ? "Full" : "Subscribe" }}
                  </button>

                  <button
                    v-else
                    class="btn btn-outline-danger btn-sm"
                    :disabled="subbing[w.id]"
                    @click="unsubscribe(w)"
                  >
                    <span
                      v-if="subbing[w.id]"
                      class="spinner-border spinner-border-sm me-1"
                    ></span>
                    Unsubscribe
                  </button>
                </div>

                <div class="mt-3" v-if="isAttending(w)">
                  <div class="small mb-1">Your rating:</div>
                  <div>
                    <button
                      v-for="i in 5"
                      :key="i"
                      class="btn btn-sm"
                      :class="
                        myRating(w.id) >= i
                          ? 'btn-warning'
                          : 'btn-outline-secondary'
                      "
                      @click="rate(w, i)"
                    >
                      ★
                    </button>
                    <small class="text-muted ms-2" v-if="ratingBusy[w.id]"
                      >Saving…</small
                    >
                  </div>
                </div>
              </div>

              <div
                v-else-if="role === 'counsellor' && w.hostUid === uid"
                class="text-muted small"
              >
                You are hosting this workshop.
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="workshops.length === 0" class="col-12">
        <div class="alert alert-info">No workshops yet.</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { RouterLink } from "vue-router";
import { auth } from "@/firebase";
import { getUserDoc } from "@/services/userService";
import {
  getAllWorkshops,
  subscribeToWorkshop,
  unsubscribeFromWorkshop,
  getUserWorkshopRating,
  setWorkshopRating,
} from "@/services/workshopService";

const loading = ref(true);
const workshops = ref([]);
const role = ref("");
const uid = computed(() => auth.currentUser?.uid || "");
const subbing = ref({});
const ratingBusy = ref({});
const ratings = ref({});

// loads role, workshops, and my ratings for subscribed items
async function load() {
  loading.value = true;
  const d = await getUserDoc(uid.value);
  role.value = d?.role || "";

  const list = await getAllWorkshops();
  workshops.value = list;

  // preload my ratings for ones I'm attending
  await Promise.all(
    list.map(async (w) => {
      if ((w.attendees || []).includes(uid.value)) {
        const r = await getUserWorkshopRating(w.id, uid.value);
        if (r?.rating) ratings.value[w.id] = r.rating;
      }
    })
  );

  loading.value = false;
}

// returns if user attends the workshop
function isAttending(w) {
  return (w.attendees || []).includes(uid.value);
}

// returns if capacity is full
function atCapacity(w) {
  return (
    w.capacity && w.capacity > 0 && (w.attendees || []).length >= w.capacity
  );
}

// subscribes current user
async function subscribe(w) {
  subbing.value = { ...subbing.value, [w.id]: true };
  try {
    await subscribeToWorkshop(w.id, uid.value);
    w.attendees = [...(w.attendees || []), uid.value];
  } finally {
    subbing.value = { ...subbing.value, [w.id]: false };
  }
}

// unsubscribes current user
async function unsubscribe(w) {
  subbing.value = { ...subbing.value, [w.id]: true };
  try {
    await unsubscribeFromWorkshop(w.id, uid.value);
    w.attendees = (w.attendees || []).filter((x) => x !== uid.value);
    delete ratings.value[w.id];
  } finally {
    subbing.value = { ...subbing.value, [w.id]: false };
  }
}

// gets rounded average stars
function roundedAvg(w) {
  const count = Number(w.ratingCount || 0);
  const sum = Number(w.ratingSum || 0);
  if (!count) return 0;
  return Math.round((sum / count) * 1) / 1; // keep 0–5 rounding
}

// local accessor
function myRating(id) {
  return ratings.value[id] || 0;
}

// sets rating for subscribed user
async function rate(w, value) {
  if (!isAttending(w)) return;
  ratingBusy.value = { ...ratingBusy.value, [w.id]: true };
  try {
    await setWorkshopRating(w.id, uid.value, value);
    const prev = ratings.value[w.id] || null;
    ratings.value[w.id] = value;

    // optimistic aggregate update
    if (prev == null) {
      w.ratingCount = Number(w.ratingCount || 0) + 1;
      w.ratingSum = Number(w.ratingSum || 0) + value;
    } else {
      w.ratingSum = Number(w.ratingSum || 0) - prev + value;
    }
  } finally {
    ratingBusy.value = { ...ratingBusy.value, [w.id]: false };
  }
}

// simple date label
function dateLabel(iso) {
  const d = new Date(iso);
  return d.toLocaleString();
}

onMounted(load);
</script>

<style>
.page-container {
  padding-top: 100px;
}
</style>
