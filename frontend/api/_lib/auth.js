import { createHmac, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

const env = () => globalThis.process?.env || {};
const COOKIE = "admin_session";
const SESSION_SECONDS = 60 * 60 * 12;

const sign = (payload) => createHmac("sha256", env().ADMIN_SESSION_SECRET).update(payload).digest("base64url");

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
};

export const adminConfigured = () => Boolean(env().ADMIN_PASSWORD && env().ADMIN_SESSION_SECRET);

export const passwordMatches = (candidate) =>
  typeof candidate === "string" && safeEqual(sign(candidate), sign(env().ADMIN_PASSWORD));

export function sessionCookie() {
  const payload = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  const secure = env().VERCEL ? "; Secure" : "";
  return `${COOKIE}=${payload}.${sign(payload)}; HttpOnly; SameSite=Strict; Path=/api${secure}; Max-Age=${SESSION_SECONDS}`;
}

export const clearCookie = () => `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0`;

export function isAdmin(req) {
  if (!adminConfigured()) return false;
  const raw = (req.headers.cookie || "").split(/;\s*/).find((part) => part.startsWith(`${COOKIE}=`));
  if (!raw) return false;
  const [expires, signature] = raw.slice(COOKIE.length + 1).split(".");
  if (!expires || !signature || !safeEqual(signature, sign(expires))) return false;
  return Number(expires) > Date.now() / 1000;
}

// Returns true when the request may continue; otherwise responds and returns false.
export function requireAdmin(req, res) {
  if (!adminConfigured()) {
    res.status(503).json({ message: "Admin is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET." });
    return false;
  }
  if (!isAdmin(req)) {
    res.status(401).json({ message: "Unauthorized." });
    return false;
  }
  return true;
}
