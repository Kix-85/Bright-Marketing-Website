import { Link } from "react-router-dom";

const NewsCard = ({ article }) => {
  const title = article.title || "Untitled article";
  const publishedAt = article.publishedAt && Number.isFinite(Date.parse(article.publishedAt))
    ? new Date(article.publishedAt).toLocaleDateString()
    : "Date unavailable";
  let articleUrl = "";
  try {
    const candidate = new URL(article.url);
    if (candidate.protocol === "https:" || candidate.protocol === "http:") articleUrl = candidate.href;
  } catch {
    // A missing or malformed publisher URL should not break the article card.
  }

  return (
    <div className="grid md:grid-cols-[250px_1fr] gap-6 bg-[#031325] rounded-2xl p-4">
      <img
        src={
          article.image || "/bgn.jpg"
        }
        alt={title}
        loading="lazy"
        onError={(event) => {
          event.currentTarget.onerror = null;
          event.currentTarget.src = "/bgn.jpg";
        }}
        className="w-full h-[180px] object-cover rounded-xl"
      />

      <div>
        <div className="flex gap-3 text-sm mb-2">
          <span className="text-[#A50C0C]">
            {article.source?.name || "Bright Marketing"}
          </span>

          <span className="text-gray-400">
            {publishedAt}
          </span>
        </div>

        <h2 className="text-white text-2xl font-semibold mb-3">
          {title}
        </h2>

        <p className="text-gray-300 mb-4">
          {article.description || "No summary is available for this article."}
        </p>

        {article.slug ? (
          <Link to={`/news/article/${encodeURIComponent(article.slug)}`} className="text-[#A50C0C]">
            Read More →
          </Link>
        ) : articleUrl ? (
          <a href={articleUrl} target="_blank" rel="noopener noreferrer" className="text-[#A50C0C]">
            Read More →
          </a>
        ) : null}
      </div>
    </div>
  );
};

export default NewsCard;
