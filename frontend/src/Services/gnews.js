import {
  fetchBackendJson,
  fetchServerlessJson,
} from "./backendApi";

const REQUEST_GAP_MS = 1100;
const CACHE_TTL_MS = 60_000;
let lastProviderRequestAt = 0;
let providerQueue = Promise.resolve();
const articleCache = new Map();
const pendingRequests = new Map();

const withProviderSpacing = (request) => {
  const next = providerQueue.then(async () => {
    const waitFor = Math.max(0, REQUEST_GAP_MS - (Date.now() - lastProviderRequestAt));
    if (waitFor) await new Promise((resolve) => setTimeout(resolve, waitFor));
    lastProviderRequestAt = Date.now();
    return request();
  });
  providerQueue = next.catch(() => {});
  return next;
};

const fetchDevelopmentDirect = async (endpoint, params) => {
  const apiKey = import.meta.env.DEV ? import.meta.env.VITE_GNEWS_API_KEY : "";
  if (!apiKey) return null;
  const url = new URL(`https://gnews.io/api/v4/${endpoint}`);
  const queryParams = Object.fromEntries(
    Object.entries(params).filter(([key]) => key !== "endpoint")
  );
  Object.entries(queryParams).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });
  const response = await fetch(url, {
    headers: { "X-Api-Key": apiKey },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    const error = new Error(`GNews returned ${response.status}`);
    error.status = response.status;
    throw error;
  }
  const data = await response.json();
  return Array.isArray(data.articles) ? data.articles : [];
};

const fetchNewsUncached = async (
  endpoint,
  params = {}
) => {
  const query = {
    endpoint: endpoint.replace(/^\//, ""),
    lang: "en",
      max: 10,
    ...params,
  };
  const backendData = await withProviderSpacing(() => fetchBackendJson("news", query));
  if (backendData?.backendErrorStatus === 429) {
    const error = new Error("The news provider is rate limiting requests.");
    error.status = 429;
    throw error;
  }
  if (Array.isArray(backendData?.articles)) return backendData.articles;

  try {
    const data = await withProviderSpacing(() => fetchServerlessJson("news", query));
    if (Array.isArray(data?.articles)) return data.articles;
  } catch (error) {
    if (error.status === 429) throw error;
    // In development only, a VITE_ key may be used as the final fallback.
  }

  if (import.meta.env.DEV && import.meta.env.VITE_GNEWS_API_KEY) {
    const directArticles = await withProviderSpacing(() => fetchDevelopmentDirect(query.endpoint, query));
    if (directArticles) return directArticles;
  }
  throw new Error("All configured news sources are unavailable");
};

const fetchNews = (endpoint, params = {}) => {
  const query = { endpoint: endpoint.replace(/^\//, ""), lang: "en", max: 10, ...params };
  const cacheKey = JSON.stringify(query);
  const cached = articleCache.get(cacheKey);
  if (cached && Date.now() - cached.savedAt < CACHE_TTL_MS) return Promise.resolve(cached.articles);
  if (pendingRequests.has(cacheKey)) return pendingRequests.get(cacheKey);

  const request = fetchNewsUncached(endpoint, params).then((articles) => {
    articleCache.set(cacheKey, { articles, savedAt: Date.now() });
    return articles;
  }).finally(() => pendingRequests.delete(cacheKey));
  pendingRequests.set(cacheKey, request);
  return request;
};

export const getTopNews = () =>
  fetchNews("/top-headlines", {
    country: "us",
  });

export const getPoliticsNews = () =>
  fetchNews("/search", {
    q: "politics",
    sortby: "publishedAt",
  });

export const getWorldNews = () =>
  fetchNews("/search", {
    q: "world",
    sortby: "publishedAt",
  });

export const getBusinessNews = () =>
  fetchNews("/search", {
    q: "business",
    sortby: "publishedAt",
  });

export const getTechnologyNews = () =>
  fetchNews("/search", {
    q: "technology",
    sortby: "publishedAt",
  });

export const getMiddleEastNews = () =>
  fetchNews("/search", {
    q: "middle east",
    sortby: "publishedAt",
  });

export const searchNews = (query) =>
  fetchNews("/search", {
    q: query,
    sortby: "publishedAt",
  });

export const getBreakingPoliticsNews = () =>
  fetchNews("/search", {
    q: "politics",
    max: 10,
    sortby: "publishedAt",
  });
