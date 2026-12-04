const firstValue = (value) => Array.isArray(value) ? value[0] : value;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ message: "Method not allowed." });
  }

  const query = req.query || {};
  const endpoint = firstValue(query.endpoint);
  if (!new Set(["search", "top-headlines"]).has(endpoint)) {
    return res.status(400).json({ message: "Invalid news request." });
  }

  const { GNEWS_API_KEY } = globalThis.process?.env || {};
  if (!GNEWS_API_KEY) return res.status(503).json({ message: "News service is not configured." });

  const url = new URL(`https://gnews.io/api/v4/${endpoint}`);
  for (const key of ["q", "country", "lang", "sortby"]) {
    const value = firstValue(query[key]);
    if (typeof value === "string" && value.trim()) url.searchParams.set(key, value.trim().slice(0, key === "q" ? 200 : 30));
  }
  const requestedMax = Number.parseInt(firstValue(query.max) || "20", 10);
  url.searchParams.set("max", String(Math.max(1, Math.min(10, Number.isNaN(requestedMax) ? 10 : requestedMax))));

  try {
    const response = await fetch(url, {
      headers: { "X-Api-Key": GNEWS_API_KEY },
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 429) {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Retry-After", "1");
      return res.status(429).json({ message: "News provider rate limit reached." });
    }
    if (!response.ok) return res.status(502).json({ message: "News provider is unavailable." });
    const data = await response.json();
    return res.status(200).json({ articles: Array.isArray(data.articles) ? data.articles : [] });
  } catch {
    return res.status(502).json({ message: "News provider is unavailable." });
  }
}
