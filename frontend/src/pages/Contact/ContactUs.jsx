import Footer from "@/components/Footer/Footer";
import Hero from "./Hero";
import ContactForm from "./email";
import ConnectSection from "./connect";

export default function Home() {
  return (
    <>
      <Hero />
      <ContactForm />
      <ConnectSection />
      <Footer />
    </>
  );
}
