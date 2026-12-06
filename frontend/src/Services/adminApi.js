import { upload } from "@vercel/blob/client";

async function request(path, options = {}) {
  const headers = {
    "X-Requested-With": "fetch",
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...options.headers,
  };
  const response = await fetch(`/api/admin/${path}`, {
    credentials: "same-origin",
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export const getSession = () => request("login");
export const login = (password) => request("login", { method: "POST", body: { password } });
export const logout = () => request("login", { method: "DELETE" });
export const listPosts = () => request("posts").then((data) => data.posts);
export const createPost = (post) => request("posts", { method: "POST", body: post }).then((data) => data.post);
export const updatePost = (id, post) =>
  request(`posts?id=${encodeURIComponent(id)}`, { method: "PUT", body: post }).then((data) => data.post);
export const togglePostPublished = (id, published) =>
  request(`posts?id=${encodeURIComponent(id)}`, { method: "PATCH", body: { published } }).then((data) => data.post);
export const deletePost = (id) => request(`posts?id=${encodeURIComponent(id)}`, { method: "DELETE" });

export const mediaType = (file) => file.type.split("/")[0];

export const ALLOWED_UPLOAD_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/mp4",
  "audio/webm",
]);

export async function uploadMedia(file, onProgress) {
  if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
    throw new Error(`${file.name}: unsupported file type (${file.type || "unknown"}).`);
  }
  const blob = await upload(`posts/${file.name}`, file, {
    access: "public",
    handleUploadUrl: "/api/admin/upload",
    onUploadProgress: ({ percentage }) => onProgress?.(percentage),
  });
  return { type: mediaType(file), url: blob.url, name: file.name };
}
