<template>
  <footer class="bg-dark text-light pt-5 pb-3 mt-5">
    <div class="container">
      <div class="row g-4">
        <div class="col-12 col-md-6 col-lg-4">
          <h5 class="mb-3">Youth Wellbeing</h5>
          <p class="mb-2">
            Support for youth mental health through counselling, workshops, and
            resources.
          </p>
          <small class=""
            >© {{ new Date().getFullYear() }} Youth Wellbeing</small
          >
        </div>
        <div class="col-6 col-lg-2">
          <h6 class="mb-3">Explore</h6>
          <ul class="list-unstyled">
            <li>
              <RouterLink class="link-light text-decoration-none" to="/"
                >Home</RouterLink
              >
            </li>
            <li>
              <RouterLink
                class="link-light text-decoration-none"
                to="/workshops"
                >Workshops</RouterLink
              >
            </li>
            <li>
              <RouterLink class="link-light text-decoration-none" to="/about"
                >About</RouterLink
              >
            </li>
          </ul>
        </div>
        <div class="col-6 col-lg-3">
          <h6 class="mb-3">Get Help</h6>
          <ul class="list-unstyled">
            <li>
              <a class="link-light text-decoration-none" href="#"
                >Emergency contacts</a
              >
            </li>
            <li>
              <a class="link-light text-decoration-none" href="#"
                >Crisis services</a
              >
            </li>
            <li>
              <a class="link-light text-decoration-none" href="#"
                >Safeguarding</a
              >
            </li>
          </ul>
        </div>
        <div class="col-12 col-lg-3">
          <h6 class="mb-3">Stay in touch</h6>
          <form class="d-flex gap-2" @submit.prevent>
            <input
              class="form-control form-control-sm"
              placeholder="Email for updates"
              type="email"
            />
            <button class="btn btn-sm btn-primary">Join</button>
          </form>
          <div class="mt-3 d-flex gap-3">
            <a class="link-light" href="#" aria-label="Twitter">𝕏</a>
            <a class="link-light" href="#" aria-label="Instagram">IG</a>
            <a class="link-light" href="#" aria-label="Facebook">Fb</a>
          </div>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup>
// renders a simple site footer
</script>
