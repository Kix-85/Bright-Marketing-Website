import myNewsMock from "@/data/myNews";
import { fetchBackendJson, fetchServerlessJson } from "./backendApi";

export async function getMyNews() {
  // Primary source: Vercel serverless function reading Prisma Postgres.
  try {
    const data = await fetchServerlessJson("my-news");
    if (Array.isArray(data?.articles)) return data.articles;
  } catch {
    // fall through to the optional standalone backend
  }
  const data = await fetchBackendJson("my-news");
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.articles)) return data.articles;
  return myNewsMock;
}
