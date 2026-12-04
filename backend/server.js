import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const envPath = resolve(process.cwd(), ".env");
try {
  const envFile = await readFile(envPath, "utf8");
  for (const line of envFile.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, "");
    }
    process.env[match[1]] = value;
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const PORT = Number(process.env.PORT) || 3001;
const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  ...(process.env.FRONTEND_ORIGIN || "").split(",").map((value) => value.trim()).filter(Boolean),
]);

const sendJson = (res, status, data) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
};

createServer((req, res) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.writeHead(204);
    res.end();
    return;
  }

  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = requestUrl.pathname;
  if (pathname === "/api/news" && req.method === "GET") {
    void handleNews(requestUrl, res);
    return;
  }
  if (pathname === "/api/my-news" && req.method === "GET") {
    void handleMyNews(res);
    return;
  }
  sendJson(res, 404, { success: false, message: "API route not found." });
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Bright Marketing API listening on http://localhost:${PORT}`);
});

async function handleNews(requestUrl, res) {
  const endpoint = requestUrl.searchParams.get("endpoint");
  if (!new Set(["search", "top-headlines"]).has(endpoint)) {
    return sendJson(res, 400, { message: "Invalid news request." });
  }
  const { GNEWS_API_KEY } = process.env;
  if (!GNEWS_API_KEY) return sendJson(res, 503, { message: "News service is not configured." });

  const allowedParams = ["q", "country", "lang", "max", "sortby"];
  const url = new URL(`https://gnews.io/api/v4/${endpoint}`);
  for (const key of allowedParams) {
    const value = requestUrl.searchParams.get(key);
    if (value) url.searchParams.set(key, value.slice(0, key === "q" ? 200 : 30));
  }
  const max = Number.parseInt(url.searchParams.get("max") || "20", 10);
  url.searchParams.set("max", String(Math.max(1, Math.min(10, Number.isNaN(max) ? 10 : max))));

  try {
    const response = await fetch(url, {
      headers: { "X-Api-Key": GNEWS_API_KEY },
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 429) {
      res.setHeader("Retry-After", "1");
      return sendJson(res, 429, { message: "News provider rate limit reached." });
    }
    if (!response.ok) return sendJson(res, 502, { message: "News provider is unavailable." });
    const data = await response.json();
    return sendJson(res, 200, data);
  } catch {
    return sendJson(res, 502, { message: "News provider is unavailable." });
  }
}

async function handleMyNews(res) {
  const { MY_NEWS_API_URL, MY_NEWS_API_TOKEN } = process.env;
  if (MY_NEWS_API_URL) {
    try {
      const cmsUrl = new URL(MY_NEWS_API_URL);
      if (!["https:", "http:"].includes(cmsUrl.protocol)) {
        return sendJson(res, 503, { message: "Article service is not configured." });
      }
      const headers = MY_NEWS_API_TOKEN ? { Authorization: `Bearer ${MY_NEWS_API_TOKEN}` } : {};
      const response = await fetch(cmsUrl, { headers, signal: AbortSignal.timeout(7000) });
      if (!response.ok) return sendJson(res, 502, { message: "Article service is unavailable." });
      const data = await response.json();
      const articles = Array.isArray(data) ? data : data.articles;
      if (!Array.isArray(articles)) return sendJson(res, 502, { message: "Article service returned an invalid response." });
      return sendJson(res, 200, { articles });
    } catch {
      return sendJson(res, 502, { message: "Article service is unavailable." });
    }
  }

  try {
    const data = JSON.parse(await readFile(new URL("./data/myNews.json", import.meta.url), "utf8"));
    return sendJson(res, 200, { articles: Array.isArray(data) ? data : [] });
  } catch {
    return sendJson(res, 200, { articles: [] });
  }
}
