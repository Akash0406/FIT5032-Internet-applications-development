<template>
  <div class="row page-container justify-content-center">
    <div class="col-12 col-sm-10 col-md-8 col-lg-5">
      <div class="card shadow-sm">
        <div class="card-body">
          <h2 class="h4 mb-3">Sign in</h2>

          <form @submit.prevent="onSubmit" novalidate>
            <div class="mb-3">
              <label class="form-label">Email</label>
              <input
                v-model.trim="email"
                class="form-control"
                type="email"
                required
              />
              <div v-if="errors.email" class="text-danger small mt-1">
                {{ errors.email }}
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label">Password</label>
              <input
                v-model="password"
                class="form-control"
                type="password"
                required
              />
              <div v-if="errors.password" class="text-danger small mt-1">
                {{ errors.password }}
              </div>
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
import { useRouter, RouterLink, useRoute } from "vue-router";
import { loginUser } from "@/services/authService";
import Navbar from "@/components/Navbar.vue";

const router = useRouter();
const route = useRoute();

const email = ref("");
const password = ref("");
const submitting = ref(false);
const errors = ref({ email: "", password: "" });
const errorBanner = ref("");

async function onSubmit() {
  errors.value = { email: "", password: "" };
  errorBanner.value = "";
  if (!email.value) errors.value.email = "Email is required.";
  if (!password.value) errors.value.password = "Password is required.";
  if (errors.value.email || errors.value.password) return;

  submitting.value = true;
  try {
    await loginUser({ email: email.value, password: password.value });
    const redirect = route.query.redirect || "/dashboard";
    router.push(redirect);
  } catch (e) {
    errorBanner.value = e.message || "Sign in failed.";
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
