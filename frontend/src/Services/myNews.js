import myNewsMock from "@/data/myNews";
import { fetchBackendJson } from "./backendApi";

export async function getMyNews() {
  const data = await fetchBackendJson("my-news");
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.articles)) return data.articles;
  return myNewsMock;
}
