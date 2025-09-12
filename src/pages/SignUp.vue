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
                required
                placeholder="Emma Williams"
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
                required
                placeholder="emma@example.com"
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
                type="password"
                required
                minlength="8"
              />
              <div class="form-text">
                Must be at least 8 characters, include a letter and a number.
              </div>
              <div v-if="errors.password" class="text-danger small mt-1">
                {{ errors.password }}
              </div>
            </div>

            <!-- Confirm Password -->
            <div class="mb-3">
              <label class="form-label">Confirm Password</label>
              <input
                v-model="confirm"
                class="form-control"
                type="password"
                required
              />
              <div v-if="errors.confirm" class="text-danger small mt-1">
                {{ errors.confirm }}
              </div>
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

          <!-- Success alert -->
          <div v-if="success" class="alert alert-success mt-3">
            Account created. Redirecting to sign in…
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from "vue";
import { useRouter, RouterLink } from "vue-router";
import { registerUser } from "@/services/authService";
import Navbar from "@/components/Navbar.vue";

const router = useRouter();

const name = ref("");
const email = ref("");
const password = ref("");
const confirm = ref("");
const submitting = ref(false);
const success = ref(false);
const errors = reactive({ name: "", email: "", password: "", confirm: "" });

function validate() {
  errors.name = name.value.length < 2 ? "Please enter your full name." : "";
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  errors.email = emailRegex.test(email.value)
    ? ""
    : "Enter a valid email address.";
  const hasLetter = /[A-Za-z]/.test(password.value);
  const hasNumber = /[0-9]/.test(password.value);
  errors.password =
    password.value.length < 8 || !hasLetter || !hasNumber
      ? "Password must be 8+ chars and include a letter and a number."
      : "";
  errors.confirm =
    password.value !== confirm.value ? "Passwords do not match." : "";
  return !errors.name && !errors.email && !errors.password && !errors.confirm;
}

async function onSubmit() {
  if (!validate()) return;
  submitting.value = true;
  try {
    await registerUser({
      name: name.value,
      email: email.value,
      password: password.value,
    });
    success.value = true;
    setTimeout(() => router.push({ name: "signin" }), 900);
  } catch (e) {
    errors.email = e.message || "Registration failed.";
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
