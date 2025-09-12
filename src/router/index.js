import { createRouter, createWebHistory } from "vue-router";
import Home from "@/pages/Home.vue";
import SignIn from "@/pages/SignIn.vue";
import SignUp from "@/pages/SignUp.vue";
import Dashboard from "@/pages/Dashboard.vue";
import Workshops from "@/pages/Workshops.vue";
import About from "@/pages/About.vue";
import { getCurrentUser } from "@/services/authService";

const routes = [
  { path: "/", name: "home", component: Home },
  {
    path: "/signin",
    name: "signin",
    component: SignIn,
    meta: { guestOnly: true },
  },
  {
    path: "/signup",
    name: "signup",
    component: SignUp,
    meta: { guestOnly: true },
  },
  {
    path: "/dashboard",
    name: "dashboard",
    component: Dashboard,
    meta: { requiresAuth: true },
  },
  {
    path: "/workshops",
    name: "workshops",
    component: Workshops,
    meta: { requiresAuth: true },
  },
  {
    path: "/about",
    name: "about",
    component: About,
    meta: { requiresAuth: true },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to) => {
  const user = getCurrentUser();
  if (to.meta.requiresAuth && !getCurrentUser()) {
    return { name: "signin", query: { redirect: to.fullPath } };
  }

  if (to.meta.guestOnly && user) {
    return { name: "home" };
  }
});

export default router;
