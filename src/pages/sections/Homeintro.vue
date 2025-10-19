<template>
  <section class="hero position-relative overflow-hidden">
    <!-- backdrop -->
    <div
      class="hero-bg"
      role="img"
      aria-label="Smiling young people outdoors"
    ></div>
    <div class="hero-overlay"></div>

    <div class="container position-relative text-white py-6">
      <div class="row align-items-center gy-4">
        <div class="col-12 col-lg-7">
          <h1 class="display-3 fw-bold lh-1 mb-3">
            We're here for <span class="text-teal">youth.</span>
          </h1>
          <p class="lead mb-4">
            Practical tools, safe spaces, and supportive people—so you can
            manage stress, build resilience, and feel more in control.
          </p>

          <div v-if="!user" class="d-flex flex-wrap gap-2">
            <RouterLink
              to="/signup"
              class="btn btn-teal btn-lg rounded-pill px-4"
              >Get started</RouterLink
            >
            <RouterLink
              to="/signin"
              class="btn btn-outline-light btn-lg rounded-pill px-4"
              >I have an account</RouterLink
            >
            <RouterLink
              to="/resources"
              class="btn btn-outline-light rounded-pill px-4"
              >Browse resources</RouterLink
            >
          </div>

          <div v-else class="d-flex flex-wrap gap-2">
            <RouterLink
              to="/dashboard"
              class="btn btn-outline-light btn-lg rounded-pill px-4"
              >Go to dashboard</RouterLink
            >
            <RouterLink
              to="/events"
              class="btn btn-outline-light btn-lg rounded-pill px-4"
              >Explore events</RouterLink
            >
            <RouterLink
              to="/workshops"
              class="btn btn-outline-light btn-lg rounded-pill px-4"
              >Workshops</RouterLink
            >
          </div>
        </div>

        <!-- quick list -->
        <div class="col-12 col-lg-5">
          <div class="bg-white shadow border-0 rounded-4 bg-opacity-75">
            <div class="card-body p-4">
              <h2 class="h5 mb-3">What you’ll find here</h2>
              <ul class="list-unstyled mb-0 small">
                <li class="mb-2">
                  • Self-help resources for stress, anxiety, sleep
                </li>
                <li class="mb-2">
                  • Events & workshops led by qualified facilitators
                </li>
                <li class="mb-2">• Private dashboard to track your progress</li>
                <li class="mb-0">
                  • Friendly community guidelines & safe messaging
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <!-- quick info Cards -->
      <div class="row g-3 mt-4">
        <div class="col-12 col-md-4">
          <div class="p-3 bg-white bg-opacity-75 rounded-3 h-100">
            <h3 class="h6 text-uppercase text-muted mb-1">Confidential</h3>
            <p class="mb-0 small">
              Your profile is private and only visible after you sign in.
            </p>
          </div>
        </div>
        <div class="col-12 col-md-4">
          <div class="p-3 bg-white bg-opacity-75 rounded-3 h-100">
            <h3 class="h6 text-uppercase text-muted mb-1">Evidence-informed</h3>
            <p class="mb-0 small">
              Practical strategies like CBT tools and mindfulness.
            </p>
          </div>
        </div>
        <div class="col-12 col-md-4">
          <div class="p-3 bg-white bg-opacity-75 rounded-3 h-100">
            <h3 class="h6 text-uppercase text-muted mb-1">Youth-friendly</h3>
            <p class="mb-0 small">
              Short tips & workshops that fit study and work.
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { RouterLink } from "vue-router";
import { getCurrentUser } from "@/services/authService";

const user = ref(null);
onMounted(() => {
  user.value = getCurrentUser();
  console.log(user);
});
</script>

<style scoped>
.hero {
  min-height: 85vh;
  display: flex;
  align-items: center;
}
.hero-bg {
  position: absolute;
  inset: 0;
  background: url("/src/assets/images/teens.jpg") center/cover no-repeat; /* replace with your asset */
  filter: saturate(105%) contrast(105%);
}
.hero-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(17, 12, 34, 0.65),
    rgba(17, 12, 34, 0.55)
  );
}
.text-teal {
  color: #22b8b1;
}
.py-6 {
  padding-top: 5.5rem;
  padding-bottom: 5.5rem;
}
</style>
