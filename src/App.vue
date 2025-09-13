<script setup>
import Navbar from "@/components/Navbar.vue";
</script>
<template>
  <Navbar />
  <router-view :key="$route.fullPath" />
</template>

<style>
.nav-wrap,
.navbar {
  width: 100%;
}
</style>
