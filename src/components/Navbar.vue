<template>
  <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
    <div class="container-fluid">
      <RouterLink to="/" class="navbar-brand">Youth Wellbeing</RouterLink>

      <button
        class="navbar-toggler"
        type="button"
        data-bs-toggle="collapse"
        data-bs-target="#mainNav"
        aria-controls="mainNav"
        aria-expanded="false"
        aria-label="Toggle navigation"
      >
        <span class="navbar-toggler-icon"></span>
      </button>

      <div id="mainNav" class="collapse navbar-collapse">
        <ul class="navbar-nav me-auto">
          <li class="nav-item">
            <RouterLink class="nav-link" to="/">Home</RouterLink>
          </li>
          <li v-if="user" class="nav-item">
            <RouterLink class="nav-link" to="/dashboard">Dashboard</RouterLink>
          </li>
          <li v-if="user" class="nav-item">
            <RouterLink class="nav-link" to="/workshops">Workshops</RouterLink>
          </li>
        </ul>

        <ul class="navbar-nav ms-auto">
          <li v-if="!user" class="nav-item">
            <RouterLink class="nav-link" to="/signin">Sign In</RouterLink>
          </li>
          <li v-if="!user" class="nav-item">
            <RouterLink class="nav-link" to="/signup">Sign Up</RouterLink>
          </li>
          <li v-if="user" class="nav-item dropdown">
            <a
              class="nav-link dropdown-toggle"
              href="#"
              role="button"
              data-bs-toggle="dropdown"
            >
              {{ user.name || user.email }}
            </a>
            <ul class="dropdown-menu dropdown-menu-end">
              <li>
                <RouterLink class="dropdown-item" to="/dashboard"
                  >Profile</RouterLink
                >
              </li>
              <li><hr class="dropdown-divider" /></li>
              <li>
                <button class="dropdown-item" @click="onLogout">Log out</button>
              </li>
            </ul>
          </li>
        </ul>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter, RouterLink } from "vue-router";
import { getCurrentUser, logout } from "@/services/authService";

const router = useRouter();
const user = ref(null);

onMounted(() => {
  user.value = getCurrentUser();
});

function onLogout() {
  logout();
  user.value = null;
  router.push({ name: "home" });
}
</script>
