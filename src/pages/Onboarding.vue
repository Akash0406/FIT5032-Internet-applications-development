<template>
  <div class="row page-container justify-content-center">
    <div class="col-12 col-sm-10 col-md-8 col-lg-7">
      <div class="card shadow-sm">
        <div class="card-body">
          <h2 class="h4 mb-2">Welcome, {{ name || "there" }} 👋</h2>
          <p class="text-muted mb-4">
            A few details so we can tailor your experience.
          </p>

          <div v-if="banner.error" class="alert alert-danger py-2">
            {{ banner.error }}
          </div>
          <div v-if="banner.success" class="alert alert-success py-2">
            {{ banner.success }}
          </div>

          <form @submit.prevent="onSubmit" v-if="loaded" novalidate>
            <div class="mb-3">
              <label class="form-label">Your role</label>
              <input class="form-control" :value="roleLabel" disabled />
            </div>

            <div v-if="role === 'youth'">
              <div class="mb-3">
                <label class="form-label">Age group</label>
                <select v-model="youth.ageGroup" class="form-select">
                  <option disabled value="">Select age group</option>
                  <option value="13-15">13–15</option>
                  <option value="16-18">16–18</option>
                  <option value="19-24">19–24</option>
                  <option value="19-24">25–40</option>
                  <option value="19-24">41–99</option>
                </select>
                <div v-if="errors.ageGroup" class="text-danger small mt-1">
                  {{ errors.ageGroup }}
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label">Areas you want help with</label>
                <input
                  v-model.trim="youth.interests"
                  class="form-control"
                  placeholder="e.g., stress, study balance"
                />
                <div class="form-text">Comma separated</div>
              </div>
              <div class="form-check mb-3">
                <input
                  id="consent"
                  class="form-check-input"
                  type="checkbox"
                  v-model="youth.consent"
                />
                <label for="consent" class="form-check-label"
                  >I agree to participate in programs.</label
                >
                <div v-if="errors.consent" class="text-danger small mt-1">
                  {{ errors.consent }}
                </div>
              </div>
            </div>

            <div v-else-if="role === 'counsellor'">
              <div class="mb-3">
                <label class="form-label">Highest qualification</label>
                <input
                  v-model.trim="counsellor.qualification"
                  class="form-control"
                  placeholder="e.g., Master of Counselling"
                />
                <div v-if="errors.qualification" class="text-danger small mt-1">
                  {{ errors.qualification }}
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label">Years of experience</label>
                <input
                  v-model.number="counsellor.years"
                  type="number"
                  min="0"
                  class="form-control"
                />
                <div v-if="errors.years" class="text-danger small mt-1">
                  {{ errors.years }}
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label">Specialties</label>
                <input
                  v-model.trim="counsellor.specialties"
                  class="form-control"
                  placeholder="e.g., anxiety, trauma-informed care"
                />
              </div>
            </div>

            <button class="btn btn-primary w-100" :disabled="saving">
              <span
                v-if="saving"
                class="spinner-border spinner-border-sm me-2"
              ></span>
              Save and continue
            </button>
          </form>

          <div v-else class="text-center py-4">
            <div class="spinner-border"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { auth } from "@/firebase";
import { fetchUserDoc, updateUserDoc } from "@/services/authService";

const router = useRouter();

const loaded = ref(false);
const saving = ref(false);
const banner = ref({ error: "", success: "" });

const name = ref("");
const role = ref("");
const youth = ref({ ageGroup: "", interests: "", consent: false });
const counsellor = ref({ qualification: "", years: null, specialties: "" });
const errors = ref({});

// load the base profile to decide form fields
async function load() {
  const u = auth.currentUser;
  if (!u) {
    router.replace({ name: "signin", query: { redirect: "/onboarding" } });
    return;
  }
  const d = await fetchUserDoc(u.uid);
  name.value = d?.name || u.displayName || "";
  role.value = d?.role || "";
  loaded.value = true;
}

const roleLabel = computed(() =>
  role.value === "counsellor" ? "Counsellor" : "Youth"
);

// validate the role-specific fields
function validate() {
  errors.value = {};
  if (role.value === "youth") {
    if (!youth.value.ageGroup) errors.value.ageGroup = "Select an age group.";
    if (!youth.value.consent) errors.value.consent = "Please provide consent.";
  } else if (role.value === "counsellor") {
    if (!counsellor.value.qualification)
      errors.value.qualification = "Qualification is required.";
    if (counsellor.value.years == null || counsellor.value.years < 0)
      errors.value.years = "Enter years of experience.";
  }
  return Object.keys(errors.value).length === 0;
}

// save answers, mark profile complete, then navigate
async function onSubmit() {
  banner.value = { error: "", success: "" };
  if (!validate()) return;
  saving.value = true;
  try {
    const u = auth.currentUser;
    if (!u) throw new Error("Not signed in");
    const payload =
      role.value === "youth"
        ? {
            profileComplete: true,
            ageGroup: youth.value.ageGroup,
            interests: youth.value.interests,
            consent: youth.value.consent,
          }
        : {
            profileComplete: true,
            qualification: counsellor.value.qualification,
            yearsExperience: counsellor.value.years,
            specialties: counsellor.value.specialties,
          };
    await updateUserDoc(u.uid, payload);
    await router.replace({ name: "dashboard" });
  } catch {
    banner.value.error = "Could not save. Please try again.";
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<style>
.page-container {
  padding-top: 100px;
}
</style>
