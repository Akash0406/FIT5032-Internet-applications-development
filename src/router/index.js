import { createRouter, createWebHistory } from "vue-router";
import Home from "@/pages/Home.vue";
import SignIn from "@/pages/SignIn.vue";
import SignUp from "@/pages/SignUp.vue";
import Dashboard from "@/pages/Dashboard.vue";

const routes = [
  { path: "/", name: "home", component: Home },
  { path: "/signin", name: "signin", component: SignIn },
  { path: "/signup", name: "signup", component: SignUp },
  {
    path: "/dashboard",
    name: "dashboard",
    component: Dashboard,
    meta: { requiresAuth: true },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !getCurrentUser()) {
    return { name: "signin", query: { redirect: to.fullPath } };
  }
});

export default router;
