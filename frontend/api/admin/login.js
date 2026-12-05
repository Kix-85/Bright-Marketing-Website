import { adminConfigured, clearCookie, passwordMatches, sessionCookie, isAdmin } from "../_lib/auth.js";

const attempts = new Map();
const WINDOW_MS = 10 * 60 * 1000;

const limited = (ip) => {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now - entry.at > WINDOW_MS) {
    attempts.set(ip, { at: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > 10;
};

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.status(200).json({ authenticated: isAdmin(req), configured: adminConfigured() });
  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", clearCookie());
    return res.status(200).json({ authenticated: false });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).json({ message: "Method not allowed." });
  }
  if (!adminConfigured()) return res.status(503).json({ message: "Admin is not configured." });
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return res.status(429).json({ message: "Too many attempts. Try again later." });
  if (!passwordMatches(req.body?.password)) return res.status(401).json({ message: "Wrong password." });
  res.setHeader("Set-Cookie", sessionCookie());
  return res.status(200).json({ authenticated: true });
}
