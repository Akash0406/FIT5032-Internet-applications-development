<script setup>
import { ref, onMounted, computed } from "vue";
import { getCurrentUser } from "@/services/authService";
import { createAppointment } from "@/services/appointmentService";
import { getFunctions, httpsCallable } from "firebase/functions";
import FullCalendar from "@fullcalendar/vue3";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

const me = ref(getCurrentUser());
const functions = getFunctions(undefined, "australia-southeast1");

const loading = ref(false);
const saving = ref(false);
const error = ref("");
const success = ref("");

const counsellors = ref([]);
const events = ref([]); // youth events
const counsellorEvents = ref([]); // counsellor events
const pending = ref([]); // counsellor pending list

const form = ref({
  title: "",
  counsellorUid: "",
  date: "",
  startTime: "",
  endTime: "",
  notes: "",
});

function to24h(s) {
  const v = String(s || "").trim();
  const m = v.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return v;
  let hh = parseInt(m[1], 10);
  const mm = m[2];
  const ap = m[3].toUpperCase();
  if (ap === "PM" && hh !== 12) hh += 12;
  if (ap === "AM" && hh === 12) hh = 0;
  return `${String(hh).padStart(2, "0")}:${mm}`;
}

async function call(name, payload) {
  const fn = httpsCallable(functions, name);
  const res = await fn(payload || {});
  return res.data;
}

const isCounsellor = computed(() =>
  counsellors.value.some((c) => c.uid === me.value?.uid)
);

const validations = computed(() => {
  const errs = [];
  const t = (s) => String(s || "").trim();
  const title = t(form.value.title);
  const cUid = t(form.value.counsellorUid);
  const date = t(form.value.date);
  const st = t(form.value.startTime);
  const et = t(form.value.endTime);
  if (title.length < 3) errs.push("Title must be at least 3 characters.");
  if (!cUid) errs.push("Select a counsellor.");
  if (!date) errs.push("Select a date.");
  if (!st || !et) errs.push("Select start and end time.");
  if (date && st && et) {
    const start = new Date(`${date}T${to24h(st)}`);
    const end = new Date(`${date}T${to24h(et)}`);
    if (isNaN(start) || isNaN(end)) errs.push("Invalid start/end time.");
    if (end <= start) errs.push("End must be after start.");
    const ms = end - start;
    if (ms < 30 * 60 * 1000) errs.push("Minimum duration is 30 minutes.");
    if (ms > 2 * 60 * 60 * 1000) errs.push("Maximum duration is 2 hours.");
    if (start.getTime() < Date.now())
      errs.push("Start time must be in the future.");
  }
  return errs;
});

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const uid = me.value?.uid || "";
    const cList = await call("listCounsellors");
    counsellors.value = Array.isArray(cList) ? cList : [];

    if (uid) {
      const mine = await call("listAppointmentsForUser", { uid });
      if (!isCounsellor.value) {
        events.value = mine.map((a) => ({
          id: a.id,
          title: a.title,
          start: a.startISO || new Date(a.startTS).toISOString(),
          end: a.endISO || new Date(a.endTS).toISOString(),
          className:
            a.status === "cancelled"
              ? "bg-secondary-subtle text-secondary"
              : a.status === "confirmed"
              ? "bg-success text-white"
              : "bg-warning text-dark",
        }));
      }
      if (isCounsellor.value) {
        const list = await call("listAppointmentsByCounsellor", { uid });
        counsellorEvents.value = list.map((a) => ({
          id: a.id,
          title: `${a.title} (${a.status})`,
          start: a.startISO || new Date(a.startTS).toISOString(),
          end: a.endISO || new Date(a.endTS).toISOString(),
          className:
            a.status === "cancelled"
              ? "bg-secondary-subtle text-secondary"
              : a.status === "confirmed"
              ? "bg-success text-white"
              : "bg-warning text-dark",
        }));
        pending.value = list.filter((x) => x.status === "pending");
      }
    }
  } catch (e) {
    error.value = "Failed to load appointments.";
    console.error(e);
  } finally {
    loading.value = false;
  }
}

async function changeStatus(id, status) {
  try {
    await call("updateAppointmentStatus", { id, status });
    await load();
  } catch (e) {
    console.error(e);
  }
}

async function submit() {
  const errs = validations.value;
  if (errs.length) return (error.value = errs[0]);
  saving.value = true;
  try {
    const startISO = `${form.value.date}T${to24h(form.value.startTime)}`;
    const endISO = `${form.value.date}T${to24h(form.value.endTime)}`;
    const c = counsellors.value.find((x) => x.uid === form.value.counsellorUid);

    await createAppointment({
      title: form.value.title,
      notes: form.value.notes,
      start: startISO,
      end: endISO,
      counsellorUid: c.uid,
      counsellorName: c.name || "",
      createdBy: me.value.displayName || me.value.email || "User",
      createdByUid: me.value.uid,
      attendeeUid: me.value.uid,
    });

    success.value = "Appointment requested!";
    error.value = "";
    await load();
  } catch (e) {
    console.error(e);
    error.value = "Failed to book.";
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div class="container">
    <div class="row g-4">
      <div class="col-lg-7">
        <div class="card shadow-sm">
          <div class="card-body">
            <h5 class="card-title mb-3">
              {{ isCounsellor ? "My Counsellor Calendar" : "My Appointments" }}
            </h5>
            <FullCalendar
              :options="{
                plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
                initialView: 'timeGridWeek',
                height: 'auto',
                slotMinTime: '09:00:00',
                slotMaxTime: '17:00:00',
                nowIndicator: true,
                events: isCounsellor ? counsellorEvents : events,
                headerToolbar: {
                  start: 'title',
                  end: 'dayGridMonth,timeGridWeek,timeGridDay prev,next today',
                },
              }"
            />
          </div>
        </div>

        <div v-if="isCounsellor && pending.length" class="card shadow-sm mt-4">
          <div class="card-body">
            <h6 class="fw-semibold mb-3">Pending Requests</h6>
            <div
              v-for="p in pending"
              :key="p.id"
              class="border-bottom pb-2 mb-2"
            >
              <div class="d-flex justify-content-between align-items-center">
                <div>
                  <div class="fw-semibold">{{ p.title }}</div>
                  <div class="text-muted small">
                    {{ new Date(p.startISO || p.startTS).toLocaleString() }} -
                    {{ new Date(p.endISO || p.endTS).toLocaleTimeString() }}
                  </div>
                </div>
                <div>
                  <button
                    class="btn btn-sm btn-success me-2"
                    @click="changeStatus(p.id, 'confirmed')"
                  >
                    Approve
                  </button>
                  <button
                    class="btn btn-sm btn-danger"
                    @click="changeStatus(p.id, 'cancelled')"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-5" v-if="!isCounsellor">
        <div class="card shadow-sm">
          <div class="card-body">
            <h6 class="fw-semibold mb-3">Book Appointment</h6>
            <div v-if="error" class="alert alert-danger">{{ error }}</div>
            <div v-if="success" class="alert alert-success">{{ success }}</div>

            <div class="mb-3">
              <label class="form-label">Title</label>
              <input
                v-model.trim="form.title"
                class="form-control"
                maxlength="120"
              />
            </div>

            <div class="mb-3">
              <label class="form-label">Counsellor</label>
              <select v-model="form.counsellorUid" class="form-select">
                <option value="">Select…</option>
                <option v-for="c in counsellors" :key="c.uid" :value="c.uid">
                  {{ c.name || c.email || c.uid }}
                </option>
              </select>
            </div>

            <div class="row">
              <div class="col-12 col-md-6 mb-3">
                <label class="form-label">Date</label>
                <input type="date" class="form-control" v-model="form.date" />
              </div>
              <div class="col-6 mb-3">
                <label class="form-label">Start</label>
                <input
                  type="time"
                  class="form-control"
                  v-model="form.startTime"
                  step="900"
                />
              </div>
              <div class="col-6 mb-3">
                <label class="form-label">End</label>
                <input
                  type="time"
                  class="form-control"
                  v-model="form.endTime"
                  step="900"
                />
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label">Notes (optional)</label>
              <textarea
                class="form-control"
                rows="3"
                v-model.trim="form.notes"
                maxlength="800"
              ></textarea>
            </div>

            <button
              class="btn btn-primary w-100"
              :disabled="saving"
              @click="submit"
            >
              <span v-if="!saving">Book Appointment</span>
              <span v-else
                ><span class="spinner-border spinner-border-sm me-1"></span
                >Saving…</span
              >
            </button>

            <p class="small text-muted mt-3 mb-0">
              Rules: 30–120 mins • 9am–5pm • No past times • Conflict checks.
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.container {
  padding-top: 100px;
}
.fc .bg-warning {
  background-color: #ffc107 !important;
}
.fc .bg-success {
  background-color: #198754 !important;
}
.fc .bg-secondary-subtle {
  background-color: rgba(108, 117, 125, 0.2) !important;
}
</style>
