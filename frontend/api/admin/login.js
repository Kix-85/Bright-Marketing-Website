import {
  adminConfigured,
  clearCookie,
  getSessionInfo,
  passwordMatches,
  requireSameOrigin,
  sessionCookie,
  setSecurityHeaders,
} from "../_lib/auth.js";

const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const MAX_TRACKED_IPS = 1000;

const getClientIp = (req) =>
  String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "")
    .split(",")[0]
    .trim() || "unknown";

const isRateLimited = (ip) => {
  const entry = attempts.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.at > WINDOW_MS) {
    attempts.delete(ip);
    return false;
  }
  return entry.count >= MAX_FAILED_ATTEMPTS;
};

const recordFailure = (ip) => {
  const now = Date.now();
  if (attempts.size >= MAX_TRACKED_IPS) {
    for (const [key, value] of attempts) {
      if (now - value.at > WINDOW_MS) attempts.delete(key);
    }
    if (attempts.size >= MAX_TRACKED_IPS) attempts.clear();
  }
  const entry = attempts.get(ip);
  if (!entry || now - entry.at > WINDOW_MS) {
    attempts.set(ip, { at: now, count: 1 });
  } else {
    entry.count += 1;
    entry.at = now;
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default async function handler(req, res) {
  setSecurityHeaders(res);

  if (req.method === "GET") {
    const session = getSessionInfo(req);
    return res.status(200).json({ ...session, configured: adminConfigured() });
  }

  if (req.method === "DELETE") {
    if (!requireSameOrigin(req, res)) return;
    res.setHeader("Set-Cookie", clearCookie());
    return res.status(200).json({ authenticated: false });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).json({ message: "Method not allowed." });
  }

  if (!requireSameOrigin(req, res)) return;
  if (!adminConfigured()) return res.status(503).json({ message: "Admin is not configured." });

  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    res.setHeader("Retry-After", String(Math.ceil(WINDOW_MS / 1000)));
    return res.status(429).json({ message: "Too many failed attempts. Please wait 15 minutes and try again." });
  }

  if (!passwordMatches(req.body?.password)) {
    recordFailure(ip);
    await sleep(350);
    return res.status(401).json({ message: "Wrong password." });
  }

  attempts.delete(ip);
  res.setHeader("Set-Cookie", sessionCookie());
  return res.status(200).json({ authenticated: true });
}
