<template>
  <div class="d-flex justify-content-center page-container">
    <div class="col-12 col-md-8 col-lg-6">
      <div class="card shadow-sm">
        <div class="card-body text-center">
          <h2 class="h4 mb-3">Your Profile</h2>

          <div v-if="user">
            <img
              src="https://avatars.githubusercontent.com/u/67006219?s=200&v=4"
              class="rounded-circle mb-3"
              alt="Avatar"
              width="84"
              height="84"
            />
            <p class="mb-1"><strong>Name:</strong> {{ user.displayName }}</p>
            <p class="mb-1"><strong>Email:</strong> {{ user.email }}</p>
            <p class="mb-1"><strong>Email:</strong> {{ user }}</p>
          </div>

          <div v-else class="text-muted">
            No user found. Please sign in again.
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { getCurrentUser } from "@/services/authService";
import Navbar from "@/components/Navbar.vue";

const user = ref(null);
onMounted(() => {
  user.value = getCurrentUser();
});
</script>

<style>
.page-container {
  padding-top: 100px;
}
</style>
