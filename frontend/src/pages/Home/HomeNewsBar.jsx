import { useState } from "react";
import BreakingNewsBar from "../News/components/NewsBar";

const HomeBreakingNewsBar = () => {
  const [articles] = useState(() => {
    try {
      const cached = localStorage.getItem("bright-news-Politics");
      const parsed = cached ? JSON.parse(cached) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  return (
    <BreakingNewsBar articles={articles} />
  );
};

export default HomeBreakingNewsBar;
