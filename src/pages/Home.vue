<template>
  <HomeIntro />
  <UpcomingWorkshops />
  <MockCsvShowcase />
  <Charts />
  <Services />
  <Location />
</template>

<script setup>
import { ref, onMounted } from "vue";
import { RouterLink } from "vue-router";
import { getCurrentUser, logout } from "@/services/authService";
import Navbar from "@/components/Navbar.vue";
import HomeIntro from "@/pages/sections/Homeintro.vue";
import Services from "@/pages/sections/Services.vue";
import UpcomingWorkshops from "@/pages/sections/UpcomingWorkshops.vue";
import Location from "@/pages/sections/Location.vue";
import MockCsvShowcase from "@/pages/sections/MockCsvShowcase.vue";
import Charts from "./sections/Charts.vue";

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
