<template>
  <div class="container page-container">
    <div class="row g-4">
      <div class="col-12 col-lg-4">
        <div class="card shadow-sm h-100">
          <div class="card-body">
            <div class="d-flex align-items-center mb-3">
              <img
                :src="photoPreview"
                class="rounded-circle me-3"
                width="72"
                height="72"
                alt="Profile"
              />
              <div>
                <h2 class="h5 mb-1">{{ userName }}</h2>
                <div class="text-muted small">{{ userEmail }}</div>
                <span class="badge bg-primary mt-2 text-capitalize">{{
                  role || "member"
                }}</span>
              </div>
            </div>

            <form @submit.prevent="onUpload" class="mb-3">
              <div class="input-group">
                <input
                  class="form-control"
                  type="file"
                  accept="image/*"
                  @change="onFile"
                />
                <button class="btn btn-outline-primary" :disabled="uploading">
                  {{ uploading ? "Uploading..." : "Upload" }}
                </button>
              </div>
              <div class="form-text">PNG/JPG ≤ 2MB.</div>
              <div v-if="uiError" class="text-danger small mt-2">
                {{ uiError }}
              </div>
            </form>

            <ul class="list-group list-group-flush small">
              <li class="list-group-item">
                <strong>Name:</strong> {{ userName }}
              </li>
              <li class="list-group-item">
                <strong>Email:</strong> {{ userEmail }}
              </li>
              <li class="list-group-item">
                <strong>Role:</strong> {{ roleLabel }}
              </li>
              <li
                class="list-group-item"
                v-if="role === 'youth' && profile.ageGroup"
              >
                <strong>Age group:</strong> {{ profile.ageGroup }}
              </li>
              <li
                class="list-group-item"
                v-if="role === 'counsellor' && profile.qualification"
              >
                <strong>Qualification:</strong> {{ profile.qualification }}
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- Counsellor side -->
      <div class="col-12 col-lg-8" v-if="role === 'counsellor'">
        <div class="card shadow-sm mb-4">
          <div class="card-body">
            <div class="d-flex align-items-center justify-content-between">
              <h3 class="h5 mb-0">Host a Workshop</h3>
            </div>
            <hr />
            <form @submit.prevent="onCreateWorkshop" class="row g-3">
              <div class="col-12">
                <label class="form-label">Title</label>
                <input
                  v-model.trim="form.title"
                  class="form-control"
                  placeholder="Anxiety Skills Lab"
                />
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label">Date & time</label>
                <input
                  v-model="form.date"
                  type="datetime-local"
                  class="form-control"
                />
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label">Mode</label>
                <select v-model="form.mode" class="form-select">
                  <option disabled value="">Select</option>
                  <option>Online</option>
                  <option>In-person</option>
                </select>
              </div>
              <div class="col-12">
                <label class="form-label">Summary</label>
                <textarea
                  v-model.trim="form.summary"
                  class="form-control"
                  rows="2"
                  placeholder="Short description"
                ></textarea>
              </div>
              <div class="col-12 col-md-8">
                <label class="form-label">Tags</label>
                <input
                  v-model.trim="form.tags"
                  class="form-control"
                  placeholder="stress, resilience"
                />
                <div class="form-text">Comma separated</div>
              </div>
              <div class="col-12 col-md-4">
                <label class="form-label">Capacity</label>
                <input
                  v-model.number="form.capacity"
                  type="number"
                  min="0"
                  class="form-control"
                />
              </div>
              <div class="col-12 d-flex gap-2">
                <button class="btn btn-primary" :disabled="creating">
                  {{ creating ? "Saving…" : "Create" }}
                </button>
                <div
                  v-if="createError"
                  class="text-danger small align-self-center"
                >
                  {{ createError }}
                </div>
                <div
                  v-if="createOk"
                  class="text-success small align-self-center"
                >
                  Created.
                </div>
              </div>
            </form>
          </div>
        </div>

        <div class="card shadow-sm">
          <div class="card-body">
            <h3 class="h5 mb-3">Your Workshops</h3>
            <div v-if="hosted.length === 0" class="text-muted">
              No workshops yet.
            </div>
            <div class="row g-3" v-else>
              <div class="col-12 col-md-6" v-for="w in hosted" :key="w.id">
                <div class="border rounded p-3 h-100">
                  <div class="d-flex align-items-start justify-content-between">
                    <div>
                      <h4 class="h6 mb-1">{{ w.title }}</h4>
                      <div class="text-muted small mb-2">
                        {{ fmt(w.date) }} · {{ w.mode }}
                      </div>
                    </div>
                    <button
                      class="btn btn-outline-danger btn-sm"
                      :disabled="deleting[w.id]"
                      @click="removeWorkshop(w)"
                      title="Delete workshop"
                    >
                      <span
                        v-if="deleting[w.id]"
                        class="spinner-border spinner-border-sm me-1"
                      ></span>
                      Delete
                    </button>
                  </div>
                  <p class="mb-2 small">{{ w.summary }}</p>
                  <div class="small text-muted mb-2">
                    <span v-for="t in w.tags || []" :key="t" class="me-2"
                      >#{{ t }}</span
                    >
                  </div>
                  <div class="small">
                    <strong>Attendees:</strong>
                    {{ (w.attendees || []).length }} / {{ w.capacity || "∞" }}
                  </div>
                  <div class="small">
                    <strong>Rating:</strong> {{ avgLabel(w) }} ({{
                      w.ratingCount || 0
                    }})
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Youth side -->
      <div class="col-12 col-lg-8" v-else>
        <div class="card shadow-sm">
          <div class="card-body">
            <h3 class="h5 mb-3">Your Registered Workshops</h3>
            <div v-if="subscribed.length === 0" class="text-muted">
              You haven’t registered for any workshops yet.
            </div>

            <div class="row g-3" v-else>
              <div class="col-12 col-md-6" v-for="w in subscribed" :key="w.id">
                <div class="border rounded p-3 h-100">
                  <div
                    class="d-flex align-items-center justify-content-between"
                  >
                    <div>
                      <h4 class="h6 mb-1">{{ w.title }}</h4>
                      <div class="text-muted small mb-2">
                        {{ fmt(w.date) }} · {{ w.mode }}
                      </div>
                    </div>
                    <button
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

                  <p class="mb-2 small">{{ w.summary }}</p>
                  <div class="small text-muted mb-2">
                    <span v-for="t in w.tags || []" :key="t" class="me-2"
                      >#{{ t }}</span
                    >
                  </div>
                  <div class="small mb-2">
                    <strong>Average:</strong> {{ avgLabel(w) }} ({{
                      w.ratingCount || 0
                    }})
                  </div>

                  <div class="mt-1">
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
              </div>
            </div>

            <div class="mt-3">
              <RouterLink class="btn btn-outline-primary btn-sm" to="/workshops"
                >Browse workshops</RouterLink
              >
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="mt-4">
      <UserAppointments />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { RouterLink } from "vue-router";
import { auth } from "@/firebase";
import {
  getUserDoc,
  updateUserDoc,
  updateAuthProfile,
} from "@/services/userService";
import { uploadProfileImage } from "@/services/storageService";
import {
  createWorkshop,
  getWorkshopsByHost,
  getSubscribedWorkshops,
  unsubscribeFromWorkshop,
  getUserWorkshopRating,
  setWorkshopRating,
  deleteWorkshop,
} from "@/services/workshopService";
import UserAppointments from "@/components/UserAppointments.vue";

const profile = ref({});
const role = ref("");
const hosted = ref([]);
const subscribed = ref([]);
const creating = ref(false);
const createError = ref("");
const createOk = ref(false);
const form = ref({
  title: "",
  date: "",
  mode: "",
  summary: "",
  tags: "",
  capacity: 0,
});

const uiError = ref("");
const uploading = ref(false);
const fileToUpload = ref(null);

const deleting = ref({});
const subbing = ref({});
const ratings = ref({});
const ratingBusy = ref({});

const userName = computed(
  () => auth.currentUser?.displayName || profile.value.name || "User"
);
const userEmail = computed(() => auth.currentUser?.email || "");
const roleLabel = computed(() =>
  role.value === "counsellor" ? "Counsellor" : "Youth"
);
const photoPreview = computed(
  () =>
    auth.currentUser?.photoURL ||
    profile.value.photoURL ||
    "https://via.placeholder.com/72?text=🙂"
);

// loads base profile and role lists
async function load() {
  const u = auth.currentUser;
  if (!u) return;
  const d = await getUserDoc(u.uid);
  profile.value = d || {};
  role.value = d?.role || "";

  if (role.value === "counsellor") {
    hosted.value = await getWorkshopsByHost(u.uid);
  } else {
    subscribed.value = await getSubscribedWorkshops(u.uid);
    await Promise.all(
      subscribed.value.map(async (w) => {
        const r = await getUserWorkshopRating(w.id, u.uid);
        if (r?.rating) ratings.value[w.id] = r.rating;
      })
    );
  }
}

// handles file input
function onFile(e) {
  uiError.value = "";
  const f = e.target.files?.[0];
  if (!f) return;
  if (!f.type.startsWith("image/")) {
    uiError.value = "Please choose an image.";
    return;
  }
  if (f.size > 2 * 1024 * 1024) {
    uiError.value = "File must be ≤ 2MB.";
    return;
  }
  fileToUpload.value = f;
  alert("Since Storage is not free, This is not implemented completely");
}

// uploads image and updates profile
async function onUpload() {
  if (!fileToUpload.value || !auth.currentUser) return;
  uploading.value = true;
  uiError.value = "";
  try {
    const url = await uploadProfileImage(
      fileToUpload.value,
      auth.currentUser.uid
    );
    await updateUserDoc(auth.currentUser.uid, { photoURL: url });
    await updateAuthProfile({ photoURL: url });
    profile.value.photoURL = url;
  } catch {
    uiError.value = "Upload failed. Try again.";
  } finally {
    uploading.value = false;
  }
}

// creates a workshop as counsellor
async function onCreateWorkshop() {
  createError.value = "";
  createOk.value = false;
  const u = auth.currentUser;
  if (!u) return;

  const t = form.value;
  if (!t.title || !t.date || !t.mode) {
    createError.value = "Title, date and mode are required.";
    return;
  }

  const safeTags = t.tags
    ? t.tags
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8)
    : [];

  creating.value = true;
  try {
    await createWorkshop({
      title: t.title,
      date: new Date(t.date).toISOString(),
      mode: t.mode,
      summary: t.summary,
      tags: safeTags,
      capacity: t.capacity,
      hostUid: u.uid,
      hostName: userName.value,
    });
    form.value = {
      title: "",
      date: "",
      mode: "",
      summary: "",
      tags: "",
      capacity: 0,
    };
    hosted.value = await getWorkshopsByHost(u.uid);
    createOk.value = true;
  } catch {
    createError.value = "Could not create workshop.";
  } finally {
    creating.value = false;
  }
}

// deletes a workshop owned by counsellor
async function removeWorkshop(w) {
  if (!confirm("Delete this workshop?")) return;
  deleting.value = { ...deleting.value, [w.id]: true };
  try {
    await deleteWorkshop(w.id);
    hosted.value = hosted.value.filter((x) => x.id !== w.id);
  } finally {
    deleting.value = { ...deleting.value, [w.id]: false };
  }
}

// unsubscribes youth from a workshop
async function unsubscribe(w) {
  const u = auth.currentUser;
  if (!u) return;
  subbing.value = { ...subbing.value, [w.id]: true };
  try {
    await unsubscribeFromWorkshop(w.id, u.uid);
    subscribed.value = subscribed.value.filter((x) => x.id !== w.id);
    delete ratings.value[w.id];
  } finally {
    subbing.value = { ...subbing.value, [w.id]: false };
  }
}

// returns my rating or 0
function myRating(id) {
  return ratings.value[id] || 0;
}

// sets my rating for a subscribed workshop
async function rate(w, value) {
  const u = auth.currentUser;
  if (!u) return;
  ratingBusy.value = { ...ratingBusy.value, [w.id]: true };
  try {
    await setWorkshopRating(w.id, u.uid, value);
    const prev = ratings.value[w.id] || null;
    ratings.value[w.id] = value;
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

// formats average for display
function avgLabel(w) {
  const c = Number(w.ratingCount || 0);
  const s = Number(w.ratingSum || 0);
  if (!c) return "—";
  return (s / c).toFixed(1);
}

// formats ISO date
function fmt(iso) {
  if (!iso) return "—";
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
