<template>
  <div class="row page-container justify-content-center">
    <div class="col-12 col-sm-10 col-md-8 col-lg-5">
      <div class="card shadow-sm">
        <div class="card-body">
          <h2 class="h4 mb-3">Sign in</h2>

          <form @submit.prevent="onSubmit" novalidate>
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
            <div class="mb-2">
              <label class="form-label">Password</label>
              <input
                v-model="password"
                class="form-control"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                required
              />
              <div v-if="errors.password" class="text-danger small mt-1">
                {{ errors.password }}
              </div>
            </div>

            <div class="d-flex justify-content-between align-items-center mb-3">
              <div class="form-check">
                <input
                  class="form-check-input"
                  type="checkbox"
                  v-model="showPassword"
                  id="showPass"
                />
                <label class="form-check-label small" for="showPass"
                  >Show password</label
                >
              </div>
              <button
                class="btn btn-link p-0 small"
                type="button"
                @click="onReset"
              >
                Forgot password?
              </button>
            </div>

            <button class="btn btn-primary w-100" :disabled="submitting">
              <span
                v-if="submitting"
                class="spinner-border spinner-border-sm me-2"
              ></span>
              Sign In
            </button>

            <p class="mt-3 mb-0 text-center">
              New here?
              <RouterLink to="/signup">Create an account</RouterLink>
            </p>
          </form>

          <!-- banners -->
          <div v-if="successBanner" class="alert alert-success mt-3">
            {{ successBanner }}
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
import { ref, watch } from "vue";
import { useRouter, RouterLink, useRoute } from "vue-router";
import { loginUser, resetPassword, mapAuthError } from "@/services/authService";

const router = useRouter();
const route = useRoute();

const email = ref("");
const password = ref("");
const showPassword = ref(false);
const submitting = ref(false);
const errors = ref({ email: "", password: "" });
const errorBanner = ref("");
const successBanner = ref("");

// toggle type visually without re-rendering the whole input
watch(showPassword, (val) => {
  const input = document.querySelector(
    'input[autocomplete="current-password"]'
  );
  if (input) input.setAttribute("type", val ? "text" : "password");
});

function isEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

async function onSubmit() {
  errors.value = { email: "", password: "" };
  errorBanner.value = "";
  successBanner.value = "";

  const normalizedEmail = (email.value || "").trim().toLowerCase();

  if (!normalizedEmail || !isEmail(normalizedEmail)) {
    errors.value.email = "Enter a valid email address.";
  }
  if (!password.value) errors.value.password = "Password is required.";
  if (errors.value.email || errors.value.password) return;

  submitting.value = true;
  try {
    await loginUser({ email: normalizedEmail, password: password.value });
    const redirect = route.query.redirect;
    if (typeof redirect === "string" && redirect.startsWith("/")) {
      router.push(redirect);
    } else {
      router.push({ name: "dashboard" });
    }
  } catch (e) {
    errorBanner.value = mapAuthError(e);
  } finally {
    submitting.value = false;
  }
}

async function onReset() {
  errorBanner.value = "";
  successBanner.value = "";
  const normalizedEmail = (email.value || "").trim().toLowerCase();
  if (!normalizedEmail || !isEmail(normalizedEmail)) {
    errors.value.email =
      "Enter your email above, then click 'Forgot password?' again.";
    return;
  }
  try {
    await resetPassword(normalizedEmail);
    successBanner.value = "Password reset email sent. Check your inbox.";
  } catch (e) {
    errorBanner.value = mapAuthError(e);
  }
}
</script>

<style>
.page-container {
  padding-top: 100px;
}
</style>
