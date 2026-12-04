import { Link } from "react-router-dom";

const BreakingNewsBar = ({ articles = [] }) => {
  const headlines = articles.slice(0, 10);
  const publisherUrl = (value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
      return "";
    }
  };

  return (
    <div className="bg-[#071a31] h-12 overflow-hidden flex items-center">
      <div className="bg-[#A50C0C] h-full px-8 flex items-center shrink-0">
        <span className="text-white font-semibold tracking-wider">
          Breaking News
        </span>
      </div>

      <div className="overflow-hidden flex-1 group">
        <div className="flex whitespace-nowrap animate-marquee transform-gpu will-change-transform group-hover:[animation-play-state:paused]">
          {[...headlines, ...headlines].map((article, index) => (
            article.slug ? (
              <Link
                key={`${article.slug}-${index}`}
                to={`/news/article/${encodeURIComponent(article.slug)}`}
                className="text-white mx-10 hover:text-[#FF2E0F] transition-colors duration-300"
              >
                ● {article.title || "Bright Marketing news"}
              </Link>
            ) : publisherUrl(article.url) ? (
              <a
                key={`${article.url}-${index}`}
                href={publisherUrl(article.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white mx-10 hover:text-[#FF2E0F] transition-colors duration-300"
              >
                ● {article.title || "Latest news"}
              </a>
            ) : (
              <span key={index} className="text-white mx-10">
                ● {article.title || "Bright Marketing news"}
              </span>
            )
          ))}
        </div>
      </div>
    </div>
  );
};

export default BreakingNewsBar;
