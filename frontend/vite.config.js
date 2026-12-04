import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import compression from "vite-plugin-compression";
import { visualizer } from "rollup-plugin-visualizer";
import { fileURLToPath, URL } from "node:url";

const localGNewsProxy = (apiKey) => ({
  name: "bright-local-gnews-proxy",
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (new URL(req.url, "http://localhost").pathname !== "/api/news") return next();
      if (req.method !== "GET") {
        res.writeHead(405, { Allow: "GET", "Content-Type": "application/json" });
        res.end(JSON.stringify({ message: "Method not allowed." }));
        return;
      }
      if (!apiKey) return next();

      const requestUrl = new URL(req.url, "http://localhost");
      const endpoint = requestUrl.searchParams.get("endpoint");
      if (!["search", "top-headlines"].includes(endpoint)) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ message: "Invalid news request." }));
        return;
      }

      const upstreamUrl = new URL(`https://gnews.io/api/v4/${endpoint}`);
      for (const key of ["q", "country", "lang", "sortby"]) {
        const value = requestUrl.searchParams.get(key);
        if (value) upstreamUrl.searchParams.set(key, value.slice(0, key === "q" ? 200 : 30));
      }
      const max = Number.parseInt(requestUrl.searchParams.get("max") || "20", 10);
      upstreamUrl.searchParams.set("max", String(Math.max(1, Math.min(10, Number.isNaN(max) ? 10 : max))));

      try {
        const upstream = await fetch(upstreamUrl, {
          headers: { "X-Api-Key": apiKey },
          signal: AbortSignal.timeout(8000),
        });
        if (upstream.status === 429) {
          res.writeHead(429, { "Content-Type": "application/json", "Retry-After": "1" });
          res.end(JSON.stringify({ message: "News provider rate limit reached." }));
          return;
        }
        if (!upstream.ok) {
          res.writeHead(502, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ message: "News provider is unavailable." }));
          return;
        }
        const data = await upstream.json();
        res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        res.end(JSON.stringify({ articles: Array.isArray(data.articles) ? data.articles : [] }));
      } catch {
        res.writeHead(502, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ message: "News provider is unavailable." }));
      }
    });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL(".", import.meta.url)), "");
  return {
  plugins: [
    react(),
    tailwindcss(),
    localGNewsProxy(env.GNEWS_API_KEY),

    compression({
      algorithm: "gzip",
    }),

    visualizer({
      filename: "dist/stats.html",
      open: false,
      gzipSize: true,
      brotliSize: true,
    }),
  ],

  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },

  build: {
    target: "esnext",
    cssCodeSplit: true,
    sourcemap: false,

   
  },
  };
});
