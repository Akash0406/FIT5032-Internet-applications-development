<script setup>
import { ref, onMounted } from "vue";
import { getCurrentUser } from "@/services/authService";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/firebase";

const me = ref(getCurrentUser());
const rows = ref([]);
const loading = ref(false);

async function cfListAppointmentsForUser(uid) {
  try {
    const fn = httpsCallable(getFunctions(app), "listAppointmentsForUser");
    const r = await fn({ uid });
    return Array.isArray(r.data) ? r.data : [];
  } catch {
    return [];
  }
}

async function load() {
  loading.value = true;
  try {
    const uid = me.value?.uid || "";
    rows.value = uid ? await cfListAppointmentsForUser(uid) : [];
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div class="card shadow-sm">
    <div class="card-body">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <h3 class="h6 mb-0">My upcoming appointments</h3>
        <a class="btn btn-sm btn-outline-primary" href="/appointments"
          >Open calendar</a
        >
      </div>
      <div v-if="loading" class="text-muted">Loading…</div>
      <div v-else-if="!rows.length" class="text-muted">
        No upcoming bookings.
      </div>
      <ul v-else class="list-group list-group-flush">
        <li
          v-for="a in rows.slice(0, 5)"
          :key="a.id"
          class="list-group-item px-0"
        >
          <div class="d-flex justify-content-between">
            <div>
              <div class="fw-semibold">{{ a.title }}</div>
              <div class="small text-muted">
                {{ new Date(a.startISO || a.startTS).toLocaleString() }}–{{
                  new Date(a.endISO || a.endTS).toLocaleTimeString()
                }}
                · {{ a.counsellorName || a.counsellorUid }}
              </div>
            </div>
            <span
              class="badge"
              :class="
                a.status === 'confirmed'
                  ? 'bg-success'
                  : a.status === 'cancelled'
                  ? 'bg-secondary'
                  : 'bg-warning text-dark'
              "
            >
              {{ a.status || "pending" }}
            </span>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>
