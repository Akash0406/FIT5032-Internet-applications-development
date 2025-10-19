<script setup>
import Navbar from "@/components/Navbar.vue";
import AppFooter from "@/components/AppFooter.vue";
import GenAIChat from "./components/GenAIChat.vue";
</script>

<template>
  <a href="#main" class="skip-link">Skip to main content</a>

  <header role="banner">
    <Navbar />
  </header>

  <main id="main" role="main" tabindex="-1">
    <router-view :key="$route.fullPath" />
  </main>

  <footer role="contentinfo">
    <AppFooter />
  </footer>
  <GenAIChat />
</template>

<style>
.nav-wrap,
.navbar {
  width: 100%;
}
:focus {
  outline: none;
}
:focus-visible {
  outline: 3px solid #0d6efd;
  outline-offset: 2px;
  border-radius: 4px;
}
.btn:focus-visible,
.form-control:focus-visible,
a:focus-visible {
  box-shadow: none;
}

.skip-link {
  position: fixed;
  left: -999px;
  top: 0.5rem;
  z-index: 10000;
  background: #0d6efd;
  color: #fff;
  padding: 0.5rem 0.75rem;
  border-radius: 0.25rem;
}
.skip-link:focus {
  left: 0.5rem;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
</style>
