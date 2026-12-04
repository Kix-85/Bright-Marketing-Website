import { useEffect, useState } from "react";
import {
  getTopNews,
  getPoliticsNews,
  getWorldNews,
  getBusinessNews,
  getTechnologyNews,
  getMiddleEastNews,
  searchNews,
} from "../../Services/gnews";
import { getMyNews } from "@/Services/myNews";
import NewsHero from "./Hero";
import BreakingNewsBar from "./components/NewsBar";
import NewsCard from "./components/NewsCard";
import SearchBar from "./components/SearchBar";
import NewsCategories from "./components/NewsCategories";
import Footer from "@/components/Footer/Footer";

const loadExternalCategory = (category) => {
  switch (category) {
    case "Politics": return getPoliticsNews();
    case "World": return getWorldNews();
    case "Business": return getBusinessNews();
    case "Technology": return getTechnologyNews();
    case "Middle East": return getMiddleEastNews();
    default: return getTopNews();
  }
};

const News = () => {
  const [articles, setArticles] = useState([]);
  const [myNewsArticles, setMyNewsArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newsError, setNewsError] = useState("");
  const [activeCategory, setActiveCategory] = useState("Politics");

  const loadNewsByCategory = async (category) => {
    setLoading(true);
    setNewsError("");

    if (category === "My News") {
      const localArticles = await getMyNews();
      setMyNewsArticles(localArticles);
      setArticles(localArticles);
      setLoading(false);
      return;
    }

    try {
      const news = await loadExternalCategory(category);
      setArticles(news);
      try {
        localStorage.setItem(`bright-news-${category}`, JSON.stringify(news));
      } catch {
        // News still works when browser storage is disabled or full.
      }
    } catch (error) {
      let cachedArticles = [];
      try {
        const cached = localStorage.getItem(`bright-news-${category}`);
        const parsed = cached ? JSON.parse(cached) : [];
        if (Array.isArray(parsed)) cachedArticles = parsed;
      } catch {
        // A damaged cache is treated as an empty result.
      }
      setArticles(cachedArticles);
      const reason = error.status === 429
        ? "The news provider is rate limiting requests. Please wait a moment."
        : "News is temporarily unavailable. Please try again later.";
      setNewsError(cachedArticles.length
        ? `Live news could not be refreshed. Showing saved articles. ${reason}`
        : reason);
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    void loadNewsByCategory(category);
  };

  const handleSearch = async (query) => {
    if (activeCategory === "My News") {
      const normalized = query.trim().toLowerCase();
      setArticles(normalized ? myNewsArticles.filter((article) =>
        `${article.title || ""} ${article.description || ""} ${article.content || ""}`.toLowerCase().includes(normalized)
      ) : myNewsArticles);
      setNewsError("");
      return;
    }

    if (!query.trim()) {
      await loadNewsByCategory(activeCategory);
      return;
    }

    setLoading(true);
    setNewsError("");
    try {
      setArticles(await searchNews(query.trim()));
    } catch (error) {
      setNewsError(error.status === 429
        ? "News is receiving too many requests. Please wait a moment and try again."
        : "News search is temporarily unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => void loadNewsByCategory("Politics"), 1000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (activeCategory === "My News") return undefined;
    const interval = setInterval(() => void loadNewsByCategory(activeCategory), 300000);
    return () => clearInterval(interval);
  }, [activeCategory]);

  return (
    <>
      <NewsHero />
      <BreakingNewsBar articles={articles} />
      <section
        className="min-h-screen py-10"
        style={{ background: "linear-gradient(90deg,#000000 0%,#112135 50%,#000000 100%)" }}
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="space-y-6">
            <SearchBar onSearch={handleSearch} />
            <NewsCategories activeCategory={activeCategory} onCategoryChange={handleCategoryChange} />

            {newsError && <p role="alert" className="text-amber-200">{newsError}</p>}
            {!loading && <div className="text-gray-400">{articles.length} Articles Found</div>}

            {loading ? (
              <div className="flex justify-center py-20" role="status" aria-label="Loading news">
                <div className="w-12 h-12 border-4 border-[#A50C0C] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : articles.length > 0 ? (
              <div className="space-y-6">
                {articles.map((article, index) => (
                  <NewsCard key={article.url || article.slug || index} article={article} />
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <h2 className="text-white text-3xl mb-4">
                  {newsError ? "News Unavailable" : "No Articles Found"}
                </h2>
                <p className="text-gray-400">
                  {newsError || (activeCategory === "My News"
                    ? "Bright Marketing articles will appear here soon."
                    : "Try another search term or category.")}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
};

export default News;
