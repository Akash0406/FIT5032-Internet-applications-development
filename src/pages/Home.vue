<template>
  <HomeIntro />
  <div>
    <!-- main -->
    <section class="py-5 bg-light rounded-3">
      <div class="container">
        <div class="row align-items-center gy-4">
          <div class="col-12 col-lg-7">
            <h1 class="display-6 fw-semibold">
              Youth Mental Health & Wellbeing
            </h1>
            <p class="lead mb-3">
              Practical tools, safe spaces, and supportive people—so you can
              manage stress, build resilience, and feel more in control.
            </p>
            <div v-if="!user" class="d-flex flex-wrap gap-2">
              <RouterLink to="/signup" class="btn btn-primary btn-lg"
                >Get Started</RouterLink
              >
              <RouterLink to="/signin" class="btn btn-outline-secondary btn-lg"
                >I have an account</RouterLink
              >
            </div>
            <div v-if="user" class="d-flex flex-wrap gap-2">
              <RouterLink to="/dashboard" class="btn btn-primary btn-lg"
                >Dashboard</RouterLink
              >
              <RouterLink
                to="/workshops"
                class="btn btn-outline-secondary btn-lg"
                >Explore Workshops</RouterLink
              >
            </div>
          </div>
          <div class="col-12 col-lg-5">
            <div class="card shadow-sm border-0">
              <div class="card-body">
                <h2 class="h5 mb-3">What you’ll find here</h2>
                <ul class="list-unstyled mb-0">
                  <li class="mb-2">
                    • Self-help resources for stress, anxiety, sleep
                  </li>
                  <li class="mb-2">
                    • Workshops & events led by qualified facilitators
                  </li>
                  <li class="mb-2">
                    • Private dashboard to track your progress
                  </li>
                  <li class="mb-2">
                    • Friendly community guidelines & safe messaging
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick info strip -->
        <div class="row g-3 mt-4">
          <div class="col-12 col-md-4">
            <div class="p-3 bg-white border rounded-3 h-100">
              <h3 class="h6 text-uppercase text-muted mb-1">Confidential</h3>
              <p class="mb-0 small">
                Your profile is private to you. We only show your info on your
                dashboard after you sign in.
              </p>
            </div>
          </div>
          <div class="col-12 col-md-4">
            <div class="p-3 bg-white border rounded-3 h-100">
              <h3 class="h6 text-uppercase text-muted mb-1">
                Evidence-informed
              </h3>
              <p class="mb-0 small">
                Resources are curated from widely used wellbeing practices like
                CBT strategies and mindfulness.
              </p>
            </div>
          </div>
          <div class="col-12 col-md-4">
            <div class="p-3 bg-white border rounded-3 h-100">
              <h3 class="h6 text-uppercase text-muted mb-1">Youth-friendly</h3>
              <p class="mb-0 small">
                Short, practical tips and workshops you can actually use between
                classes and work.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Tips -->
    <section class="py-5">
      <div class="container">
        <!-- Wellbeing tips (simple dynamic list) -->
        <div class="row mt-4">
          <div class="col-12 col-lg-8">
            <div class="p-3 border rounded-3">
              <h3 class="h6 text-uppercase text-muted">Quick wellbeing tips</h3>
              <ul class="mb-0">
                <li v-for="(tip, i) in tips" :key="`tip-${i}`">{{ tip }}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { RouterLink } from "vue-router";
import { getCurrentUser, logout } from "@/services/authService";
import Navbar from "@/components/Navbar.vue";
import HomeIntro from "@/pages/sections/Homeintro.vue";

const user = ref(null);

onMounted(() => {
  user.value = getCurrentUser();
});

const tips = ref([
  "Move your body for 10 minutes—walk, stretch, or dance to one song.",
  "Try the “two-good-things” reflection before bed.",
  "Break big tasks into 15-minute focus blocks.",
  "Drink water before your first coffee or energy drink.",
]);
</script>
