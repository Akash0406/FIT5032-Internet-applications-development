import { createRouter, createWebHistory } from "vue-router";
import Home from "@/pages/Home.vue";
import SignIn from "@/pages/SignIn.vue";
import SignUp from "@/pages/SignUp.vue";
import Dashboard from "@/pages/Dashboard.vue";
import Workshops from "@/pages/Workshops.vue";
import About from "@/pages/About.vue";
import Onboarding from "@/pages/Onboarding.vue";
import EmergencySupport from "@/pages/EmergencySupport.vue";
import { getCurrentUser, onUserStateChange } from "@/services/authService";
import { db } from "@/firebase";
import { doc, getDoc } from "firebase/firestore";
import Location from "@/pages/Location.vue";
import ApiDocs from "@/pages/ApiDocs.vue";
import Appointment from "@/pages/Appointment.vue";

let cachedUser = getCurrentUser() || null;
let authReady = false;
const authReadyPromise = new Promise((resolve) => {
  // i keep auth user in sync and resolve once when ready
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
  {
    path: "/onboarding",
    name: "onboarding",
    component: Onboarding,
    meta: { requiresAuth: true, allowIncompleteProfile: true },
  },
  {
    path: "/emergency",
    name: "emergency",
    component: EmergencySupport,
    meta: { requiresAuth: true, allowIncompleteProfile: true },
  },
  {
    path: "/location",
    name: "location",
    component: Location,
    meta: { requiresAuth: true, allowIncompleteProfile: true },
  },
  {
    path: "/accessibility",
    name: "accessibility",
    component: EmergencySupport,
    meta: { requiresAuth: true, allowIncompleteProfile: true },
  },
  {
    path: "/events",
    name: "/events",
    component: Workshops,
    meta: { requiresAuth: true, allowIncompleteProfile: true },
  },
  { path: "/api-docs", name: "api-docs", component: ApiDocs },
  {
    path: "/appointments",
    name: "appointments",
    component: Appointment,
    meta: { requiresAuth: true },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// wait for first auth event, then return live user
function ensureAuthReady() {
  return authReady ? Promise.resolve(cachedUser) : authReadyPromise;
}

// fetch the latest user doc every time
async function getUserDoc(uid) {
  if (!uid) return null;
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

// protect routes, enforce onboarding, and optional role
router.beforeEach(async (to) => {
  const user = await ensureAuthReady();

  if (to.meta.requiresAuth && !user) {
    return { name: "signin", query: { redirect: to.fullPath } };
  }

  if (to.meta.guestOnly && user) {
    return { name: "home" };
  }

  if (user && !to.meta.allowIncompleteProfile) {
    const d = await getUserDoc(user.uid);
    if (!d || d.profileComplete !== true) {
      if (to.name !== "onboarding") return { name: "onboarding" };
    }
  }

  if (to.meta.role) {
    const d = await getUserDoc(user?.uid);
    if (!d || d.role !== to.meta.role) return { name: "unauthorized" };
  }
});

router.afterEach(() => {
  requestAnimationFrame(() => {
    document.getElementById("main")?.focus();
  });
});

export default router;
