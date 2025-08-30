const USERS_KEY = "users";
const SESSION_KEY = "session";

// --- helpers ---
function readUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
}
function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}
function writeSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}
export function getCurrentUser() {
  const s = localStorage.getItem(SESSION_KEY);
  return s ? JSON.parse(s) : null;
}
export function logout() {
  localStorage.removeItem(SESSION_KEY);
}

// Simple SHA-256 hashing using Web Crypto
async function hash(text) {
  const enc = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// --- public API ---
export async function registerUser({ name, email, password }) {
  const users = readUsers();
  const exists = users.some(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  );
  if (exists) throw new Error("Email already registered");

  const passwordHash = await hash(password);
  const newUser = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: email.trim(),
    passwordHash,
    role: "youth", // default role (you can extend later)
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);
  writeUsers(users);
  return {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    role: newUser.role,
  };
}

export async function loginUser({ email, password }) {
  const users = readUsers();
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) throw new Error("Invalid email or password");

  const passwordHash = await hash(password);
  if (passwordHash !== user.passwordHash)
    throw new Error("Invalid email or password");

  // create "session"
  writeSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
  return getCurrentUser();
}
