<template>
  <div class="text-center">
    <h1 class="display-6 mb-3">
      Welcome to the Youth Mental Health & Wellbeing App
    </h1>
    <p class="lead">
      Explore resources, sign up, and view your dashboard after signing in.
    </p>
    <div class="mt-4">
      <RouterLink to="/signup" class="btn btn-primary me-2"
        >Get Started</RouterLink
      >
      <RouterLink to="/signin" class="btn btn-outline-secondary"
        >I already have an account</RouterLink
      >
    </div>
  </div>
</template>

<script setup></script>
