import { createRouter, createWebHistory } from "vue-router";
import Home from "@/pages/Home.vue";
import SignIn from "@/pages/SignIn.vue";
import SignUp from "@/pages/SignUp.vue";
import Dashboard from "@/pages/Dashboard.vue";
import Workshops from "@/pages/Workshops.vue";
import About from "@/pages/About.vue";
import { getCurrentUser, onUserStateChange } from "@/services/authService";
import { db } from "@/firebase";
import { doc, getDoc } from "firebase/firestore";

let cachedUser = getCurrentUser() || null;
let authReady = false;
const authReadyPromise = new Promise((resolve) => {
  // listens once to mark auth ready, keeps listening to keep cachedUser fresh
  onUserStateChange((u) => {
    cachedUser = u;
    if (!authReady) {
      authReady = true;
      resolve(u);
    }
  });
});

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

// waits for first auth event, then returns live cached user
function ensureAuthReady() {
  return authReady ? Promise.resolve(cachedUser) : authReadyPromise;
}

// gets user role from Firestore if a route specifies meta.role
async function getUserRole(uid) {
  if (!uid) return null;
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data().role : null;
}

// global guard for auth + optional role checks
router.beforeEach(async (to) => {
  const user = await ensureAuthReady();

  if (to.meta.requiresAuth && !user) {
    return { name: "signin", query: { redirect: to.fullPath } };
  }

  if (to.meta.guestOnly && user) {
    return { name: "home" };
  }

  if (to.meta.role) {
    const role = await getUserRole(user?.uid);
    if (role !== to.meta.role) return { name: "unauthorized" };
  }
});

export default router;
