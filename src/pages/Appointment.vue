<script setup>
import { ref, onMounted, computed } from "vue";
import { getCurrentUser } from "@/services/authService";
import {
  createAppointment,
  getAppointmentsForUser,
  getAppointmentsByCounsellor,
  listCounsellors,
  cancelAppointment,
} from "@/services/appointmentService";

import FullCalendar from "@fullcalendar/vue3";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

const me = ref(getCurrentUser());
const loading = ref(false);
const saving = ref(false);
const error = ref("");
const success = ref("");

const counsellors = ref([]);
const events = ref([]);

const form = ref({
  title: "",
  counsellorUid: "",
  date: "",
  startTime: "",
  endTime: "",
  notes: "",
});

const nowLocalISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

const minDateTime = ref(nowLocalISO());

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
    const start = new Date(`${date}T${st}`);
    const end = new Date(`${date}T${et}`);
    if (isNaN(start) || isNaN(end)) errs.push("Invalid start/end time.");
    if (end <= start) errs.push("End must be after start.");
    const ms = end - start;
    if (ms < 30 * 60 * 1000) errs.push("Minimum duration is 30 minutes.");
    if (ms > 2 * 60 * 60 * 1000) errs.push("Maximum duration is 2 hours.");
    const h1 = start.getHours();
    const h2 = end.getHours();
    if (h1 < 9 || h2 > 17 || (h2 === 17 && end.getMinutes() > 0)) {
      errs.push("Office hours are 9:00–17:00.");
    }
    if (start.getTime() < Date.now())
      errs.push("Start time must be in the future.");
  }
  return errs;
});

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const [cList, myAppts] = await Promise.all([
      listCounsellors(),
      getAppointmentsForUser(me.value.uid),
    ]);
    counsellors.value = cList;

    events.value = myAppts.map((a) => ({
      id: a.id,
      title: a.title,
      start: a.startISO,
      end: a.endISO,
      display: a.status === "cancelled" ? "background" : "auto",
      className:
        a.status === "cancelled"
          ? "bg-secondary-subtle text-secondary"
          : a.status === "confirmed"
          ? "bg-success text-white"
          : "bg-warning text-dark",
      extendedProps: {
        status: a.status,
        counsellorUid: a.counsellorUid,
        notes: a.notes || "",
      },
    }));
  } catch (e) {
    error.value = "Failed to load appointments.";
  } finally {
    loading.value = false;
  }
}

async function onCounsellorChange() {
  if (!form.value.counsellorUid) return;
  // Load counsellor's busy blocks for better visibility on calendar
  try {
    const busy = await getAppointmentsByCounsellor(form.value.counsellorUid);
    const busyEvents = busy.map((a) => ({
      id: `busy_${a.id}`,
      title: "Busy",
      start: a.startISO,
      end: a.endISO,
      display: "background",
      className: "bg-danger-subtle",
    }));
    // keep user's own events + busy blocks (remove old busy first)
    events.value = [
      ...events.value.filter((e) => !String(e.id).startsWith("busy_")),
      ...busyEvents,
    ];
  } catch (_) {}
}

function resetForm() {
  form.value = {
    title: "",
    counsellorUid: "",
    date: "",
    startTime: "",
    endTime: "",
    notes: "",
  };
  success.value = "";
  error.value = "";
}

async function submit() {
  error.value = "";
  success.value = "";
  const errs = validations.value;
  if (errs.length) {
    error.value = errs[0];
    return;
  }
  saving.value = true;
  try {
    const startISO = `${form.value.date}T${form.value.startTime}`;
    const endISO = `${form.value.date}T${form.value.endTime}`;
    const c = counsellors.value.find((x) => x.uid === form.value.counsellorUid);

    const created = await createAppointment({
      title: form.value.title,
      notes: form.value.notes,
      start: startISO,
      end: endISO,
      counsellorUid: form.value.counsellorUid,
      counsellorName: c?.name || "",
      createdBy: me.value.displayName || me.value.email || "User",
      createdByUid: me.value.uid,
      attendeeUid: me.value.uid,
    });

    success.value = "Appointment requested successfully.";
    // reflect on calendar
    events.value.push({
      id: created.id,
      title: created.title,
      start: created.startISO,
      end: created.endISO,
      className: "bg-warning text-dark",
      extendedProps: {
        status: created.status,
        counsellorUid: created.counsellorUid,
      },
    });
    resetForm();
  } catch (e) {
    const map = {
      auth_required: "Please sign in again.",
      counsellor_required: "Select a counsellor.",
      title_invalid: "Title must be at least 3 characters.",
      start_invalid: "Invalid start time.",
      end_invalid: "Invalid end time.",
      range_invalid: "End must be after start.",
      too_short: "Minimum duration is 30 minutes.",
      too_long: "Maximum duration is 2 hours.",
      past_not_allowed: "Start time must be in the future.",
      outside_office_hours: "Office hours are 9:00–17:00.",
      conflict: "That time conflicts with another booking for the counsellor.",
    };
    error.value = map[e?.message] || "Could not create appointment.";
  } finally {
    saving.value = false;
  }
}

async function handleEventClick(arg) {
  const id = arg.event.id;
  const isBusy = String(id).startsWith("busy_");
  if (isBusy) return;
  // allow user to cancel their own created appointments
  try {
    await cancelAppointment(id);
    arg.event.setProp("className", "bg-secondary-subtle text-secondary");
    arg.event.setExtendedProp("status", "cancelled");
  } catch (_) {
    // ignore UI error
  }
}

onMounted(load);
</script>

<template>
  <div class="container">
    <div class="row g-4">
      <div class="col-12 col-lg-7">
        <div class="card shadow-sm">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h2 class="h5 mb-0">🗓️ Appointments</h2>
              <button
                class="btn btn-outline-secondary btn-sm"
                :disabled="loading"
                @click="load"
              >
                <span v-if="!loading">Refresh</span>
                <span v-else>
                  <span class="spinner-border spinner-border-sm me-1"></span>
                  Loading…
                </span>
              </button>
            </div>

            <FullCalendar
              :options="{
                plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
                initialView: 'timeGridWeek',
                height: 'auto',
                slotMinTime: '09:00:00',
                slotMaxTime: '17:00:00',
                nowIndicator: true,
                selectable: true,
                initialDate: new Date(),
                events,
                eventClick: handleEventClick,
                headerToolbar: {
                  start: 'title',
                  center: '',
                  end: 'dayGridMonth,timeGridWeek,timeGridDay prev,next today',
                },
              }"
            />
          </div>
        </div>
      </div>

      <div class="col-12 col-lg-5">
        <div class="card shadow-sm">
          <div class="card-body">
            <h3 class="h6 mb-3">Create appointment</h3>

            <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>
            <div v-if="success" class="alert alert-success py-2">
              {{ success }}
            </div>

            <div class="mb-3">
              <label class="form-label">Title</label>
              <input
                class="form-control"
                v-model.trim="form.title"
                maxlength="120"
                placeholder="e.g., Check-in session"
                aria-describedby="titleHelp"
              />
              <div id="titleHelp" class="form-text">
                Min 3 chars; no special HTML.
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label">Counsellor</label>
              <select
                class="form-select"
                v-model="form.counsellorUid"
                @change="onCounsellorChange"
              >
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
              <div class="form-text">Max 800 chars.</div>
            </div>

            <div class="d-grid gap-2">
              <button
                class="btn btn-primary"
                :disabled="saving"
                @click="submit"
              >
                <span v-if="!saving">Book Appointment</span>
                <span v-else
                  ><span class="spinner-border spinner-border-sm me-1"></span>
                  Saving…</span
                >
              </button>
              <button
                class="btn btn-light border"
                @click="resetForm"
                :disabled="saving"
              >
                Reset
              </button>
            </div>

            <hr class="my-4" />
            <p class="small text-muted mb-0">
              Rules: 30–120 mins • 9am–5pm • No past times • Counsellor conflict
              checks • Cancel by clicking your event.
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
.fc .bg-danger-subtle {
  background-color: rgba(220, 53, 69, 0.15) !important;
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
