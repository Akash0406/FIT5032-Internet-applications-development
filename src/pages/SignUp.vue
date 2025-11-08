<template>
  <div class="row page-container justify-content-center">
    <div class="col-12 col-sm-10 col-md-8 col-lg-6">
      <div class="card shadow-sm">
        <div class="card-body">
          <h2 class="h4 mb-3">Create your account</h2>

          <div v-if="errorBanner" class="alert alert-danger py-2">
            {{ errorBanner }}
          </div>
          <div v-if="success" class="alert alert-success py-2">
            Account created. Let’s set up your profile…
          </div>

          <form @submit.prevent="onSubmit" novalidate>
            <div class="mb-3">
              <label class="form-label">Full Name</label>
              <input
                v-model.trim="name"
                class="form-control"
                type="text"
                placeholder="Akash Kumar Singh"
              />
              <div v-if="errors.name" class="text-danger small mt-1">
                {{ errors.name }}
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label">Email</label>
              <input
                v-model.trim="email"
                class="form-control"
                type="email"
                autocomplete="username"
              />
              <div v-if="errors.email" class="text-danger small mt-1">
                {{ errors.email }}
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label">Password</label>
              <div class="input-group">
                <input
                  :type="showPass ? 'text' : 'password'"
                  v-model="password"
                  class="form-control"
                  autocomplete="new-password"
                />
                <button
                  class="btn btn-outline-secondary"
                  type="button"
                  @click="showPass = !showPass"
                >
                  {{ showPass ? "Hide" : "Show" }}
                </button>
              </div>
              <div class="form-text">
                8+ chars, include a letter and a number.
              </div>
              <div v-if="errors.password" class="text-danger small mt-1">
                {{ errors.password }}
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label">Confirm Password</label>
              <input
                :type="showPass ? 'text' : 'password'"
                v-model="confirm"
                class="form-control"
                autocomplete="new-password"
              />
              <div v-if="errors.confirm" class="text-danger small mt-1">
                {{ errors.confirm }}
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label d-block mb-2">I am</label>
              <div class="d-flex gap-3">
                <div class="form-check">
                  <input
                    class="form-check-input"
                    type="radio"
                    id="role-youth"
                    value="youth"
                    v-model="role"
                  />
                  <label class="form-check-label" for="role-youth">Youth</label>
                </div>
                <div class="form-check">
                  <input
                    class="form-check-input"
                    type="radio"
                    id="role-counsellor"
                    value="counsellor"
                    v-model="role"
                  />
                  <label class="form-check-label" for="role-counsellor"
                    >Counsellor</label
                  >
                </div>
              </div>
              <div v-if="errors.role" class="text-danger small mt-1">
                {{ errors.role }}
              </div>
            </div>

            <button class="btn btn-primary w-100" :disabled="submitting">
              <span
                v-if="submitting"
                class="spinner-border spinner-border-sm me-2"
              ></span>
              Create account
            </button>

            <div class="text-center mt-3">
              <RouterLink class="small" :to="{ name: 'signin' }"
                >Already have an account? Sign in</RouterLink
              >
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter, RouterLink } from "vue-router";
import { registerUser, mapAuthError } from "@/services/authService";

const router = useRouter();

const name = ref("");
const email = ref("");
const password = ref("");
const confirm = ref("");
const role = ref("");

const showPass = ref(false);
const errors = ref({
  name: "",
  email: "",
  password: "",
  confirm: "",
  role: "",
});
const submitting = ref(false);
const success = ref(false);
const errorBanner = ref("");

// validates signup fields incl role
function validate() {
  errors.value = { name: "", email: "", password: "", confirm: "", role: "" };
  const n = name.value.trim();
  const e = email.value.trim().toLowerCase();
  const p = password.value;
  const validRole = role.value === "youth" || role.value === "counsellor";
  if (n.length < 2) errors.value.name = "Please enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    errors.value.email = "Enter a valid email address.";
  if (!(p.length >= 8 && /[A-Za-z]/.test(p) && /[0-9]/.test(p)))
    errors.value.password =
      "Password must be 8+ chars with a letter and a number.";
  if (p !== confirm.value) errors.value.confirm = "Passwords do not match.";
  if (!validRole) errors.value.role = "Please select Youth or Counsellor.";
  return Object.values(errors.value).every((v) => !v);
}

// creates user and routes to onboarding
async function onSubmit() {
  errorBanner.value = "";
  success.value = false;
  if (!validate()) return;
  submitting.value = true;
  try {
    await registerUser({
      name: name.value.trim(),
      email: email.value.trim().toLowerCase(),
      password: password.value,
      role: role.value,
    });
    success.value = true;
    router.replace({ name: "onboarding" });
  } catch (e) {
    errorBanner.value = mapAuthError(e);
  } finally {
    submitting.value = false;
  }
}
</script>

<style>
.page-container {
  padding-top: 100px;
}
</style>
