import Footer from "@/components/Footer/Footer";
import Hero from "./Hero";
import AboutSection from "./AboutSection";
import ServicesSection from "./services";
import CTASection from "./ctasection";


export default function Home() {
  return (
    <>
      <Hero />
      <AboutSection />
      <ServicesSection />
        <CTASection />
      <Footer />
    </>
  );
}
