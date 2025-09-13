<script setup>
import Navbar from "@/components/Navbar.vue";
import AppFooter from "@/components/AppFooter.vue";
</script>
<template>
  <Navbar />
  <router-view :key="$route.fullPath" />
  <AppFooter />
</template>

<style>
.nav-wrap,
.navbar {
  width: 100%;
}
</style>
