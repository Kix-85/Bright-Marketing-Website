import { prisma } from "../_lib/db.js";
import { requireAdmin } from "../_lib/auth.js";
import { blobUrl, cleanHtml, cleanMedia, slugify } from "../_lib/sanitize.js";

const first = (value) => (Array.isArray(value) ? value[0] : value);
const MAX_CONTENT_LENGTH = 150_000;

function readBody(body) {
  const title = String(body?.title || "").trim().slice(0, 200);
  if (!title) return { error: "Title is required." };
  const rawContent = typeof body?.content === "string" ? body.content : "";
  if (rawContent.length > MAX_CONTENT_LENGTH) return { error: "Content is too large." };
  const publishedAt = body?.publishedAt ? new Date(body.publishedAt) : new Date();
  return {
    data: {
      title,
      description: String(body?.description || "").trim().slice(0, 1000),
      content: cleanHtml(rawContent),
      coverImage: blobUrl(body?.coverImage),
      media: cleanMedia(body?.media),
      published: body?.published !== false,
      publishedAt: Number.isNaN(publishedAt.getTime()) ? new Date() : publishedAt,
    },
  };
}

async function uniqueSlug(title, ignoreId) {
  const base = slugify(title);
  for (let n = 0; n < 50; n += 1) {
    const slug = n ? `${base}-${n + 1}` : base;
    const existing = await prisma.post.findUnique({ where: { slug }, select: { id: true } });
    if (!existing || existing.id === ignoreId) return slug;
  }
  return `${base}-${Date.now()}`;
}

export default async function handler(req, res) {
  if (!requireAdmin(req, res)) return;

  try {
    if (req.method === "GET") {
      const posts = await prisma.post.findMany({ orderBy: { publishedAt: "desc" } });
      return res.status(200).json({ posts });
    }

    if (req.method === "POST") {
      const { data, error } = readBody(req.body);
      if (error) return res.status(400).json({ message: error });
      const post = await prisma.post.create({ data: { ...data, slug: await uniqueSlug(data.title) } });
      return res.status(201).json({ post });
    }

    const id = first(req.query?.id);
    if (req.method === "PUT") {
      if (!id) return res.status(400).json({ message: "Missing id." });
      const { data, error } = readBody(req.body);
      if (error) return res.status(400).json({ message: error });
      const post = await prisma.post.update({ where: { id }, data });
      return res.status(200).json({ post });
    }

    if (req.method === "PATCH") {
      if (!id) return res.status(400).json({ message: "Missing id." });
      if (typeof req.body?.published !== "boolean") {
        return res.status(400).json({ message: "Published boolean is required." });
      }
      const post = await prisma.post.update({
        where: { id },
        data: { published: req.body.published },
      });
      return res.status(200).json({ post });
    }

    if (req.method === "DELETE") {
      if (!id) return res.status(400).json({ message: "Missing id." });
      await prisma.post.delete({ where: { id } });
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST, PUT, PATCH, DELETE");
    return res.status(405).json({ message: "Method not allowed." });
  } catch (error) {
    if (error?.code === "P2025") return res.status(404).json({ message: "Post not found." });
    console.error("admin/posts failed", error);
    return res.status(500).json({ message: "Database error." });
  }
}
