import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

const env = () => globalThis.process?.env || {};
const COOKIE = "admin_session";
const TOKEN_VERSION = "v1";
const SESSION_SECONDS = 60 * 60 * 12;
const MAX_PASSWORD_LENGTH = 256;

const isProduction = () => Boolean(env().VERCEL || env().NODE_ENV === "production");

const sign = (payload) =>
  createHmac("sha256", env().ADMIN_SESSION_SECRET).update(payload).digest("base64url");

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
};

export function setSecurityHeaders(res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
}

export const adminConfigured = () =>
  Boolean(env().ADMIN_PASSWORD?.trim() && env().ADMIN_SESSION_SECRET?.trim());

export const passwordMatches = (candidate) =>
  typeof candidate === "string" &&
  candidate.length > 0 &&
  candidate.length <= MAX_PASSWORD_LENGTH &&
  safeEqual(sign(candidate), sign(env().ADMIN_PASSWORD));

export function sessionCookie() {
  const expires = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  const nonce = randomBytes(16).toString("hex");
  const payload = `${TOKEN_VERSION}.${expires}.${nonce}`;
  const secure = isProduction() ? "; Secure" : "";
  return `${COOKIE}=${payload}.${sign(payload)}; HttpOnly; SameSite=Strict; Path=/api${secure}; Max-Age=${SESSION_SECONDS}`;
}

export function clearCookie() {
  const secure = isProduction() ? "; Secure" : "";
  return `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/api${secure}; Max-Age=0`;
}

export function getSessionInfo(req) {
  if (!adminConfigured()) return { authenticated: false, expiresAt: null };
  const raw = (req.headers.cookie || "").split(/;\s*/).find((part) => part.startsWith(`${COOKIE}=`));
  if (!raw) return { authenticated: false, expiresAt: null };

  const parts = raw.slice(COOKIE.length + 1).split(".");
  if (parts.length !== 4) return { authenticated: false, expiresAt: null };

  const [version, expires, nonce, signature] = parts;
  if (version !== TOKEN_VERSION || !expires || !nonce || !signature) {
    return { authenticated: false, expiresAt: null };
  }

  const payload = `${version}.${expires}.${nonce}`;
  if (!safeEqual(signature, sign(payload))) return { authenticated: false, expiresAt: null };

  const expiresNum = Number(expires);
  const nowSec = Date.now() / 1000;
  if (!Number.isFinite(expiresNum) || expiresNum <= nowSec || expiresNum > nowSec + SESSION_SECONDS + 60) {
    return { authenticated: false, expiresAt: null };
  }

  return { authenticated: true, expiresAt: new Date(expiresNum * 1000).toISOString() };
}

export const isAdmin = (req) => getSessionInfo(req).authenticated;

// Defense-in-depth CSRF check for mutating admin requests.
export function isSameOrigin(req) {
  const fetchSite = String(req.headers["sec-fetch-site"] || "").toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false;

  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim().toLowerCase();
  if (!host) return false;

  const origin = req.headers.origin;
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  const referer = req.headers.referer;
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  return true;
}

export function requireSameOrigin(req, res) {
  if (!isSameOrigin(req)) {
    res.status(403).json({ message: "Forbidden origin." });
    return false;
  }
  return true;
}

// Returns true when the request may continue; otherwise responds and returns false.
export function requireAdmin(req, res) {
  setSecurityHeaders(res);
  if (!adminConfigured()) {
    res.status(503).json({ message: "Admin is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET." });
    return false;
  }
  if (!isAdmin(req)) {
    res.status(401).json({ message: "Unauthorized." });
    return false;
  }
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && !requireSameOrigin(req, res)) {
    return false;
  }
  return true;
}
