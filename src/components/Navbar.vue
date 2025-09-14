<template>
  <div class="nav-wrap fixed-top py-3">
    <nav class="navbar navbar-expand-lg shadow-sm px-3 py-2 bg-brand">
      <div class="container-fluid">
        <!-- Brand -->
        <RouterLink
          to="/"
          class="navbar-brand d-flex align-items-center gap-2 fw-semibold text-white me-2"
        >
          <span class="brand-badge">YW</span>
          <span>Youth Wellbeing</span>
        </RouterLink>

        <button
          class="navbar-toggler border-0"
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
          <!-- CENTER NAV -->
          <ul class="navbar-nav center-nav mx-auto">
            <li class="nav-item">
              <RouterLink class="nav-link text-white" to="/">Home</RouterLink>
            </li>
            <!-- dashboard link for signed-in users -->
            <li v-if="user" class="nav-item">
              <RouterLink class="nav-link text-white-50" to="/dashboard"
                >Dashboard</RouterLink
              >
            </li>

            <!-- Resources hidden if not logged in -->
            <li v-if="user" class="nav-item">
              <RouterLink class="nav-link text-white" to="/resources"
                >Resources</RouterLink
              >
            </li>

            <!-- Events with Workshops -->
            <li class="nav-item dropdown">
              <a
                class="nav-link dropdown-toggle text-white"
                href="#"
                role="button"
                data-bs-toggle="dropdown"
              >
                Events
              </a>
              <ul class="dropdown-menu">
                <li>
                  <RouterLink class="dropdown-item" to="/events"
                    >All Events</RouterLink
                  >
                </li>
                <li>
                  <RouterLink class="dropdown-item" to="/workshops"
                    >Workshops</RouterLink
                  >
                </li>
              </ul>
            </li>

            <!-- Donate hidden if not logged in -->
            <li v-if="user" class="nav-item">
              <RouterLink class="nav-link text-white" to="/donate"
                >Donate</RouterLink
              >
            </li>

            <li class="nav-item">
              <RouterLink class="nav-link text-white" to="/emergency"
                >Emergency Support</RouterLink
              >
            </li>

            <li class="nav-item">
              <RouterLink class="nav-link text-white" to="/accessibility"
                >Accessibility</RouterLink
              >
            </li>

            <li class="nav-item">
              <RouterLink class="nav-link text-white" to="/about"
                >About Us</RouterLink
              >
            </li>
          </ul>

          <!-- ACCOUNT ACTIONS -->
          <div class="d-flex align-items-center gap-2 ms-auto">
            <!-- logged OUT -->
            <template v-if="!user">
              <RouterLink
                to="/signin"
                class="btn btn-outline-light btn-sm rounded-pill px-3"
                >Sign In</RouterLink
              >
              <RouterLink
                to="/signup"
                class="btn btn-teal btn-sm rounded-pill px-3"
                >Sign Up</RouterLink
              >
            </template>

            <!-- logged IN -->
            <li v-else class="nav-item dropdown list-unstyled">
              <a
                class="nav-link dropdown-toggle text-white"
                href="#"
                role="button"
                data-bs-toggle="dropdown"
              >
                {{ displayName }}
              </a>
              <ul class="dropdown-menu dropdown-menu-end">
                <li>
                  <RouterLink class="dropdown-item" to="/dashboard"
                    >Profile</RouterLink
                  >
                </li>
                <li><hr class="dropdown-divider" /></li>
                <li>
                  <button
                    class="dropdown-item text-danger fw-semibold"
                    @click="onLogout"
                  >
                    Logout
                  </button>
                </li>
              </ul>
            </li>
          </div>
        </div>
      </div>
    </nav>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useRouter, RouterLink } from "vue-router";
import {
  getCurrentUser,
  onUserStateChange,
  logout,
} from "@/services/authService";

const router = useRouter();
const user = ref(getCurrentUser());

let unsubscribe = null;
onMounted(() => {
  unsubscribe = onUserStateChange((u) => {
    user.value = u;
  });
});
onUnmounted(() => {
  if (typeof unsubscribe === "function") unsubscribe();
});

const displayName = computed(() => {
  if (!user.value) return "";
  return user.value.displayName || user.value.email || "Account";
});

async function onLogout() {
  await logout();
  user.value = null;
  router.push({ name: "home" });
}
</script>

<style scoped>
/* sticky + floating look */
.nav-wrap {
  pointer-events: none;
}
.nav-wrap .navbar {
  pointer-events: auto;
}

/* Brand */
.bg-brand {
  background: #212529;
}
/* deep purple */
.navbar-toggler {
  filter: invert(1);
} /* white burger */

.brand-badge {
  display: inline-grid;
  place-items: center;
  width: 3rem;
  height: 2rem;
  border-radius: 50%;
  background: #22b8b1;
  color: #0b0b0b;
  font-weight: 800;
}

/* CENTERED + EVEN SPACING */
.center-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.25rem;
  flex: 1 1 auto;
}
.center-nav > .nav-item > .nav-link {
  padding: 0.5rem 1rem;
  border-radius: 20px;
}
.center-nav > .nav-item > .nav-link:hover {
  background: rgba(255, 255, 255, 0.08);
}

/* CTA color */
.btn-teal {
  background: #22b8b1;
  border-color: #22b8b1;
  color: #0b0b0b;
}

/* Small screens: rounded corners only */
.navbar {
  border-radius: 10px;
}

/* Desktop: pill shape */
@media (min-width: 992px) {
  .navbar {
    border-radius: 10rem;
  }
}
</style>
