import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Footer from "@/components/Footer/Footer";
import { getMyNews } from "@/Services/myNews";

export default function NewsArticle() {
  const { slug } = useParams();
  const [article, setArticle] = useState(null);
  const [loadedSlug, setLoadedSlug] = useState("");

  useEffect(() => {
    let isCurrent = true;
    getMyNews().then((articles) => {
      if (isCurrent) setArticle(articles.find((item) => item.slug === slug) || null);
    }).finally(() => {
      if (isCurrent) setLoadedSlug(slug);
    });
    return () => { isCurrent = false; };
  }, [slug]);

  const publicationDate = article?.publishedAt && Number.isFinite(Date.parse(article.publishedAt))
    ? new Date(article.publishedAt).toLocaleDateString()
    : "";

  return (
    <>
      <section className="min-h-screen py-16" style={{ background: "linear-gradient(90deg,#000000 0%,#112135 50%,#000000 100%)" }}>
        <article className="max-w-4xl mx-auto px-6 text-white">
          <Link to="/news" className="text-[#A50C0C]">← Back to News</Link>
          {loadedSlug !== slug ? (
            <p role="status" className="py-24 text-center text-gray-300">Loading article…</p>
          ) : article ? (
            <>
              <div className="mt-8 flex gap-3 text-sm text-gray-400">
                <span className="text-[#A50C0C]">{article.source?.name || "Bright Marketing"}</span>
                {publicationDate && <time dateTime={article.publishedAt}>{publicationDate}</time>}
              </div>
              <h1 className="mt-3 mb-8 text-3xl md:text-5xl font-bold">{article.title}</h1>
              {article.image && <img src={article.image} alt={article.title || ""} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "/bgn.jpg"; }} className="w-full max-h-[480px] object-cover rounded-2xl mb-8" />}
              {article.description && <p className="text-xl text-gray-300 mb-6">{article.description}</p>}
              <div className="text-gray-200 leading-8 whitespace-pre-wrap">{article.content || article.description}</div>
            </>
          ) : (
            <div className="py-24 text-center">
              <h1 className="text-white text-3xl mb-4">Article not found</h1>
              <p className="text-gray-400">This Bright Marketing article may have been removed.</p>
            </div>
          )}
        </article>
      </section>
      <Footer />
    </>
  );
}
