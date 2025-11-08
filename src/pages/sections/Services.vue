<template>
  <section id="services" class="py-5 bg-light">
    <div class="container">
      <h2 class="h3 text-center mb-4">Our Services</h2>
      <p class="text-muted text-center mb-5">
        Practical support for youth mental health and wellbeing.
      </p>

      <div class="row g-4">
        <div
          v-for="s in services"
          :key="s.key"
          class="col-12 col-md-6 col-lg-4"
        >
          <div class="card h-100 shadow-sm">
            <div class="card-body d-flex">
              <div class="fs-1 me-3" aria-hidden="true">{{ s.emoji }}</div>
              <div>
                <h3 class="h5 mb-1">{{ s.title }}</h3>
                <p class="text-muted mb-0">{{ s.desc }}</p>
              </div>
            </div>
            <div class="card-footer bg-transparent border-0 pt-0">
              <RouterLink
                class="btn btn-sm btn-outline-primary"
                :to="s.cta.to"
                >{{ s.cta.label }}</RouterLink
              >
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
// provides a services grid
const services = [
  {
    key: "counselling",
    emoji: "🧠",
    title: "1-to-1 Counselling",
    desc: "Private sessions with qualified counsellors.",
    cta: { label: "Book a session", to: "/workshops" },
  },
  {
    key: "workshops",
    emoji: "📚",
    title: "Workshops",
    desc: "Group workshops on stress, anxiety, and resilience.",
    cta: { label: "See workshops", to: "/workshops" },
  },
  {
    key: "resources",
    emoji: "🧭",
    title: "Resources",
    desc: "Guides and articles to support daily wellbeing.",
    cta: { label: "Explore resources", to: "/about" },
  },
  {
    key: "community",
    emoji: "🤝",
    title: "Peer Community",
    desc: "Safe spaces moderated by trained mentors.",
    cta: { label: "Learn more", to: "/about" },
  },
  {
    key: "checkins",
    emoji: "📈",
    title: "Weekly Check-ins",
    desc: "Track your mood and reflect over time.",
    cta: { label: "Get started", to: "/dashboard" },
  },
  {
    key: "emergency",
    emoji: "⛑️",
    title: "Crisis Links",
    desc: "Immediate help if you or someone is at risk.",
    cta: { label: "View options", to: "/about" },
  },
];
</script>
