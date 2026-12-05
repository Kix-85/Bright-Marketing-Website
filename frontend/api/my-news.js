import { prisma } from "./_lib/db.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ message: "Method not allowed." });
  }
  try {
    const posts = await prisma.post.findMany({
      where: { published: true, publishedAt: { lte: new Date() } },
      orderBy: { publishedAt: "desc" },
    });
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    const articles = posts.map((post) => ({
      slug: post.slug,
      title: post.title,
      description: post.description,
      content: post.content,
      image: post.coverImage || post.media.find?.((item) => item.type === "image")?.url || "",
      media: post.media,
      source: { name: "Bright Marketing" },
      publishedAt: post.publishedAt.toISOString(),
    }));
    return res.status(200).json({ articles });
  } catch (error) {
    console.error("my-news failed", error);
    res.setHeader("Cache-Control", "no-store");
    return res.status(500).json({ message: "Article service is unavailable." });
  }
}
