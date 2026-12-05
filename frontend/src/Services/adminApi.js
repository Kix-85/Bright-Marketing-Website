import { upload } from "@vercel/blob/client";

async function request(path, options = {}) {
  const response = await fetch(`/api/admin/${path}`, {
    credentials: "same-origin",
    headers: options.body ? { "Content-Type": "application/json" } : undefined,
    ...options,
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
export const updatePost = (id, post) => request(`posts?id=${encodeURIComponent(id)}`, { method: "PUT", body: post }).then((data) => data.post);
export const deletePost = (id) => request(`posts?id=${encodeURIComponent(id)}`, { method: "DELETE" });

export const mediaType = (file) => file.type.split("/")[0];

export async function uploadMedia(file, onProgress) {
  const blob = await upload(`posts/${file.name}`, file, {
    access: "public",
    handleUploadUrl: "/api/admin/upload",
    onUploadProgress: ({ percentage }) => onProgress?.(percentage),
  });
  return { type: mediaType(file), url: blob.url, name: file.name };
}
