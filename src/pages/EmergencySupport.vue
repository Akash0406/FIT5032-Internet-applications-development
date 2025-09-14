<template>
  <div class="container page-container">
    <div class="mb-4">
      <div
        class="alert alert-danger d-flex align-items-center justify-content-between"
      >
        <div>
          <strong
            >If you or someone is in immediate danger, call 000 now.</strong
          >
        </div>
        <a class="btn btn-light" href="tel:000" aria-label="Call 000"
          >Call 000</a
        >
      </div>
    </div>

    <h1 class="h4 mb-3">Emergency & Crisis Support (Australia)</h1>
    <p class="text-muted mb-4">
      Free, confidential support is available 24/7. Pick what feels right for
      you.
    </p>

    <div class="row g-4">
      <div class="col-12 col-md-6 col-lg-4" v-for="h in helplines" :key="h.key">
        <div class="card h-100 shadow-sm">
          <div class="card-body d-flex flex-column">
            <div class="d-flex align-items-start mb-2">
              <div class="fs-2 me-2" aria-hidden="true">{{ h.emoji }}</div>
              <div>
                <h2 class="h5 mb-1">{{ h.name }}</h2>
                <div class="text-muted small">{{ h.tagline }}</div>
              </div>
            </div>

            <p class="small text-muted mb-3">{{ h.desc }}</p>

            <div class="mt-auto d-flex flex-wrap gap-2">
              <a class="btn btn-primary btn-sm" :href="`tel:${h.tel}`"
                >Call {{ h.phone }}</a
              >
              <a
                class="btn btn-outline-secondary btn-sm"
                :href="h.site"
                target="_blank"
                rel="noopener"
                >Visit website</a
              >
            </div>
          </div>
        </div>
      </div>
    </div>

    <hr class="my-4" />

    <div class="row g-4">
      <div class="col-12 col-lg-8">
        <div class="card shadow-sm">
          <div class="card-body">
            <h3 class="h6">Not sure who to contact?</h3>
            <p class="small text-muted mb-2">
              If you’re unsure, call Lifeline or Kids Helpline (for ages 5–25).
              If life is in danger, call 000 or go to the nearest emergency
              department.
            </p>
            <ul class="small text-muted mb-0">
              <li>
                You can also talk to your GP or university health service.
              </li>
              <li>
                If you’re outside Australia, use your local emergency number.
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div class="col-12 col-lg-4">
        <div class="card shadow-sm">
          <div class="card-body">
            <h3 class="h6">Quick calm</h3>
            <p class="small text-muted mb-2">
              Try a 5–4–3–2–1 grounding: notice 5 things you see, 4 you feel, 3
              you hear, 2 you smell, 1 you taste.
            </p>
            <p class="small text-muted mb-0">
              This isn’t a substitute for help—reach out using the options
              above.
            </p>
          </div>
        </div>
      </div>
    </div>

    <p class="small text-muted mt-4 mb-0">
      This page is information only and isn’t a clinical service. In an
      emergency, call 000.
    </p>
  </div>
</template>

<script setup>
// render emergency contacts (AU)
const helplines = [
  {
    key: "lifeline",
    emoji: "🧡",
    name: "Lifeline",
    tagline: "24/7 crisis support",
    desc: "Support for anyone feeling overwhelmed, in distress, or needing to talk.",
    phone: "13 11 14",
    tel: "131114",
    site: "https://www.lifeline.org.au/",
  },
  {
    key: "scbs",
    emoji: "📞",
    name: "Suicide Call Back Service",
    tagline: "24/7 phone, chat & video",
    desc: "Support for anyone at risk of suicide, concerned for someone, or bereaved.",
    phone: "1300 659 467",
    tel: "1300659467",
    site: "https://www.suicidecallbackservice.org.au/",
  },
];
</script>

<style>
.page-container {
  padding-top: 100px;
}
</style>
