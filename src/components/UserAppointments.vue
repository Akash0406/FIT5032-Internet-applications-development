<script setup>
import { ref, onMounted, computed } from "vue";
import { getCurrentUser } from "@/services/authService";
import { cancelAppointment } from "@/services/appointmentService";
import { getFunctions, httpsCallable } from "firebase/functions";

// region-aware functions instance
const functions = getFunctions(undefined, "australia-southeast1");

const me = ref(getCurrentUser());
const loading = ref(false);
const error = ref("");
const rows = ref([]);

// Callables
async function fetchAppointments(uid) {
  const fn = httpsCallable(functions, "listAppointmentsForUser");
  const res = await fn({ uid });
  return Array.isArray(res.data) ? res.data : [];
}

async function load() {
  if (!me.value?.uid) return;
  loading.value = true;
  error.value = "";
  try {
    rows.value = await fetchAppointments(me.value.uid);
  } catch (e) {
    console.error(e);
    error.value = "Could not load your appointments.";
  } finally {
    loading.value = false;
  }
}

function fmtRange(a) {
  const s = new Date(a.startISO || a.startTS);
  const e = new Date(a.endISO || a.endTS);
  return `${s.toLocaleString()} – ${e.toLocaleTimeString()}`;
}

const upcoming = computed(() =>
  [...rows.value].sort((a, b) => (a.startTS || 0) - (b.startTS || 0))
);

function canCancel(a) {
  const now = Date.now();
  const starts = new Date(a.startISO || a.startTS).getTime();
  return a.status !== "cancelled" && starts > now;
}

async function onCancel(a) {
  if (!canCancel(a)) return;
  const ok = confirm(`Cancel "${a.title}" on ${fmtRange(a)}?`);
  if (!ok) return;
  try {
    await cancelAppointment(a.id);
    // Optimistic UI
    a.status = "cancelled";
  } catch (e) {
    console.error(e);
    alert("Sorry, couldn't cancel this appointment.");
  }
}

onMounted(load);
</script>

<template>
  <div class="card shadow-sm">
    <div class="card-body">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <h3 class="h6 mb-0">My Appointments</h3>
        <a class="btn btn-sm btn-outline-primary" href="/appointments"
          >Open calendar</a
        >
      </div>

      <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>
      <div v-else-if="loading" class="text-muted">Loading…</div>
      <div v-else-if="!upcoming.length" class="text-muted">
        No bookings yet.
      </div>

      <div v-else class="table-responsive">
        <table class="table align-middle">
          <thead>
            <tr>
              <th style="min-width: 160px">When</th>
              <th>Title</th>
              <th style="min-width: 160px">Counsellor</th>
              <th style="width: 1%">Status</th>
              <th style="width: 1%"></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="a in upcoming"
              :key="a.id"
              :class="{ 'table-light': a.status === 'cancelled' }"
            >
              <td class="small">{{ fmtRange(a) }}</td>
              <td class="fw-semibold">{{ a.title || "Appointment" }}</td>
              <td>{{ a.counsellorName || a.counsellorUid }}</td>
              <td>
                <span
                  class="badge"
                  :class="{
                    'bg-success': a.status === 'confirmed',
                    'bg-warning text-dark': a.status === 'pending',
                    'bg-secondary': a.status === 'cancelled',
                  }"
                >
                  {{ a.status || "pending" }}
                </span>
              </td>
              <td class="text-end">
                <button
                  class="btn btn-sm btn-outline-danger"
                  :disabled="!canCancel(a)"
                  @click="onCancel(a)"
                  title="Cancel this appointment"
                >
                  Cancel
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <p class="text-muted small mb-0">
          You can cancel only future appointments. For changes within short
          notice, contact your counsellor.
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.table td,
.table th {
  vertical-align: middle;
}
</style>
