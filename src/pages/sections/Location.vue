<template>
  <section id="location" class="py-5 bg-light">
    <div class="container">
      <h2 class="h3 text-center mb-4">Where to find us</h2>

      <div class="row g-4 align-items-stretch">
        <div class="col-12 col-lg-6">
          <div class="card h-100 shadow-sm">
            <div class="card-body">
              <h3 class="h5 mb-2">{{ orgName }}</h3>
              <p class="mb-2">{{ addressLine1 }}<br />{{ addressLine2 }}</p>
              <p class="mb-2"><strong>Hours:</strong> Mon–Fri 9:00–17:00</p>
              <p class="mb-0">
                <strong>Contact:</strong>
                <a :href="'mailto:' + email">{{ email }}</a> · {{ phone }}
              </p>
            </div>
            <div class="card-footer bg-transparent border-0 pt-0">
              <a
                class="btn btn-sm btn-outline-primary"
                :href="mapLink"
                target="_blank"
                rel="noopener"
                >Open in Google Maps</a
              >
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-6">
          <div class="ratio ratio-16x9 rounded shadow-sm overflow-hidden">
            <iframe
              :src="embedSrc"
              style="border: 0"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              allowfullscreen
              title="Map"
            ></iframe>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
// shows address and map embed
const orgName = "Youth Wellbeing";
const addressLine1 = "Building 12, 123 Campus Way";
const addressLine2 = "Clayton VIC 3168, Australia";
const email = "contact@youthwellbeing.example";
const phone = "+61 3 9000 0000";
const query = encodeURIComponent(`${addressLine1}, ${addressLine2}`);
const mapLink = `https://www.google.com/maps/search/?api=1&query=${query}`;
const embedSrc = `https://www.google.com/maps?q=${query}&output=embed`;
</script>
