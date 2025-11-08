<template>
  <div class="about-page container">
    <!-- Mission / Intro -->
    <section class="text-center mb-5">
      <h1 class="fw-bold mb-3">About Us</h1>
      <p class="lead">
        At <strong>Youth Wellbeing</strong>, we are dedicated to supporting
        young people in building resilience, improving mental health, and
        achieving personal growth. Our mission is to create a safe, inclusive,
        and engaging platform that connects youth with counsellors, resources,
        and workshops designed to empower them.
      </p>
    </section>

    <!-- Our Mission -->
    <section class="mb-5">
      <h2 class="text-center fw-semibold mb-4">Our Mission</h2>
      <div class="row justify-content-center">
        <div class="col-md-8">
          <div class="card shadow-sm p-4 rounded-3">
            <p>
              We believe mental health is just as important as physical health.
              Through counselling, workshops, and community resources, we aim to
              reduce stigma, promote positive wellbeing, and ensure every young
              person has access to the support they need.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Team Section -->
    <section>
      <h2 class="text-center fw-semibold mb-4">Meet Our Counsellors</h2>
      <div class="row g-4">
        <div
          v-for="(counsellor, index) in counsellors"
          :key="index"
          class="col-md-4 col-sm-6"
        >
          <div class="card h-100 shadow-sm border-0">
            <img
              :src="counsellor.image"
              class="card-img-top rounded-top"
              :alt="counsellor.name"
            />
            <div class="card-body">
              <h5 class="card-title fw-bold">{{ counsellor.name }}</h5>
              <p class="card-text text-muted">{{ counsellor.speciality }}</p>
              <p class="small">{{ counsellor.bio }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { reactive } from "vue";

// Dummy counsellor data (can later fetch from backend / JSON)
const counsellors = reactive([
  {
    name: "Dr. Raj Patel",
    speciality: "Youth Psychologist",
    bio: "Over 10 years of experience supporting young people with stress, anxiety, and emotional resilience.",
    image: "https://via.placeholder.com/300x200?text=Dr+Raj+Patel",
  },
  {
    name: "Emma Williams",
    speciality: "Wellbeing Counsellor",
    bio: "Passionate about mindfulness and stress management. Helps students build confidence and coping strategies.",
    image: "https://via.placeholder.com/300x200?text=Emma+Williams",
  },
  {
    name: "Michael Chen",
    speciality: "Mental Health Advocate",
    bio: "Focuses on resilience training, leadership development, and group workshops for youth empowerment.",
    image: "https://via.placeholder.com/300x200?text=Michael+Chen",
  },
]);
</script>

<style scoped>
.about-page h1,
.about-page h2 {
  color: #2c3e50;
}

.card-img-top {
  object-fit: cover;
  height: 200px;
}
.container {
  padding-top: 100px;
}
</style>
