import Footer from "@/components/Footer/Footer";
import Hero from "./hero";
import EventAbout from "./about";
import EventSchedule from "./EventSchedule";
import SponsorCTA from "./sponser";



export default function Home() {
  return (
    <>
      <Hero />
      <EventAbout />
      <EventSchedule />
      <SponsorCTA />
     
      <Footer />
    </>
  );
}
