import { prisma } from "./_lib/db.js";

const firstValue = (value) => Array.isArray(value) ? value[0] : value;
const REFRESH_MS = 30 * 60 * 1000; // GNews data is renewed every 30 minutes.

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ message: "Method not allowed." });
  }

  const query = req.query || {};
  const endpoint = firstValue(query.endpoint);
  if (!new Set(["search", "top-headlines"]).has(endpoint)) {
    return res.status(400).json({ message: "Invalid news request." });
  }

  const params = new URLSearchParams();
  for (const key of ["q", "country", "lang", "sortby"]) {
    const value = firstValue(query[key]);
    if (typeof value === "string" && value.trim()) params.set(key, value.trim().slice(0, key === "q" ? 200 : 30));
  }
  const requestedMax = Number.parseInt(firstValue(query.max) || "20", 10);
  params.set("max", String(Math.max(1, Math.min(10, Number.isNaN(requestedMax) ? 10 : requestedMax))));
  params.sort();
  const key = `${endpoint}?${params}`;

  let cached = null;
  try {
    cached = await prisma.newsCache.findUnique({ where: { key } });
  } catch (error) {
    console.error("news cache read failed", error);
  }

  const age = cached ? Date.now() - cached.fetchedAt.getTime() : Infinity;
  if (cached && age < REFRESH_MS) {
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    return res.status(200).json({ articles: cached.articles, fetchedAt: cached.fetchedAt });
  }

  const serveStale = (status, message) => {
    if (cached) {
      res.setHeader("Cache-Control", "public, s-maxage=60");
      return res.status(200).json({ articles: cached.articles, fetchedAt: cached.fetchedAt, stale: true });
    }
    res.setHeader("Cache-Control", "no-store");
    return res.status(status).json({ message });
  };

  const { GNEWS_API_KEY } = globalThis.process?.env || {};
  if (!GNEWS_API_KEY) return serveStale(503, "News service is not configured.");

  try {
    const response = await fetch(`https://gnews.io/api/v4/${endpoint}?${params}`, {
      headers: { "X-Api-Key": GNEWS_API_KEY },
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 429) {
      res.setHeader("Retry-After", "1");
      return serveStale(429, "News provider rate limit reached.");
    }
    if (!response.ok) return serveStale(502, "News provider is unavailable.");
    const data = await response.json();
    const articles = Array.isArray(data.articles) ? data.articles : [];
    const fetchedAt = new Date();
    try {
      await prisma.newsCache.upsert({
        where: { key },
        create: { key, articles, fetchedAt },
        update: { articles, fetchedAt },
      });
    } catch (error) {
      console.error("news cache write failed", error);
    }
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    return res.status(200).json({ articles, fetchedAt });
  } catch {
    return serveStale(502, "News provider is unavailable.");
  }
}
