<template>
  <div class="row page-container justify-content-center">
    <div class="col-12 col-sm-10 col-md-8 col-lg-6">
      <div class="card shadow-sm">
        <div class="card-body">
          <h2 class="h4 mb-3">Create your account</h2>

          <form @submit.prevent="onSubmit" novalidate>
            <!-- Name -->
            <div class="mb-3">
              <label class="form-label">Full Name</label>
              <input
                v-model.trim="name"
                class="form-control"
                type="text"
                placeholder="Akash Kumar Singh"
                required
              />
              <div v-if="errors.name" class="text-danger small mt-1">
                {{ errors.name }}
              </div>
            </div>

            <!-- Email -->
            <div class="mb-3">
              <label class="form-label">Email</label>
              <input
                v-model.trim="email"
                class="form-control"
                type="email"
                autocomplete="username"
                required
              />
              <div v-if="errors.email" class="text-danger small mt-1">
                {{ errors.email }}
              </div>
            </div>

            <!-- Password -->
            <div class="mb-3">
              <label class="form-label">Password</label>
              <input
                v-model="password"
                class="form-control"
                :type="showPass ? 'text' : 'password'"
                autocomplete="new-password"
                required
              />
              <div class="form-text">
                8+ chars, include a letter and a number.
              </div>
              <div v-if="errors.password" class="text-danger small mt-1">
                {{ errors.password }}
              </div>
            </div>

            <!-- Confirm -->
            <div class="mb-3">
              <label class="form-label">Confirm Password</label>
              <input
                v-model="confirm"
                class="form-control"
                :type="showPass ? 'text' : 'password'"
                required
              />
              <div v-if="errors.confirm" class="text-danger small mt-1">
                {{ errors.confirm }}
              </div>
            </div>

            <div class="form-check mb-3">
              <input
                id="showPass"
                class="form-check-input"
                type="checkbox"
                v-model="showPass"
              />
              <label class="form-check-label small" for="showPass"
                >Show password</label
              >
            </div>

            <button class="btn btn-primary w-100" :disabled="submitting">
              <span
                v-if="submitting"
                class="spinner-border spinner-border-sm me-2"
              ></span>
              Create Account
            </button>

            <p class="mt-3 mb-0 text-center">
              Already have an account?
              <RouterLink to="/signin">Sign in</RouterLink>
            </p>
          </form>

          <div v-if="success" class="alert alert-success mt-3">
            Account created. Redirecting…
          </div>
          <div v-if="errorBanner" class="alert alert-danger mt-3">
            {{ errorBanner }}
          </div>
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
const showPass = ref(false);

const errors = ref({ name: "", email: "", password: "", confirm: "" });
const submitting = ref(false);
const success = ref(false);
const errorBanner = ref("");

function isEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}
function strongPassword(v) {
  return v.length >= 8 && /[A-Za-z]/.test(v) && /[0-9]/.test(v);
}

function validate() {
  errors.value = { name: "", email: "", password: "", confirm: "" };
  const n = name.value.trim();
  const e = email.value.trim().toLowerCase();
  const p = password.value;

  if (n.length < 2) errors.value.name = "Please enter your full name.";
  if (!isEmail(e)) errors.value.email = "Enter a valid email address.";
  if (!strongPassword(p))
    errors.value.password =
      "Password must be 8+ chars and include a letter and a number.";
  if (p !== confirm.value) errors.value.confirm = "Passwords do not match.";

  return (
    !errors.value.name &&
    !errors.value.email &&
    !errors.value.password &&
    !errors.value.confirm
  );
}

async function onSubmit() {
  errorBanner.value = "";
  if (!validate()) return;

  submitting.value = true;
  try {
    await registerUser({
      name: name.value.trim(),
      email: email.value.trim().toLowerCase(),
      password: password.value,
    });
    success.value = true;
    setTimeout(() => router.push({ name: "dashboard" }), 900);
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
