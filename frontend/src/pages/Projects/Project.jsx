import { useState } from "react";

import Footer from "@/components/Footer/Footer";
import ProjectsGrid from "./ProjectsGrid";
import Hero from "./Hero";
import ProjectsFilter from "./ProjectsFilter";
import ProjectProcess from "./ProjectProcess";
import ClientLogos from "./ClientLogos";
import ProjectStats from "./ProjectStats";
import ProjectsCTA from "./ProjectsCTA";
export default function Home() {
  const [activeCategory, setActiveCategory] =
    useState("All Projects");

  return (
    <>

      <Hero />

      <ProjectsFilter
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
      />
      <ProjectsGrid activeCategory={activeCategory} />
      <ProjectProcess />
      <ClientLogos />
      <ProjectStats />
      <ProjectsCTA />
      <Footer />
    </>
  );
}
