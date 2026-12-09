import { MotionConfig } from "framer-motion";
import { Nav } from "./components/Nav";
import { Hero } from "./components/Hero";
import { Marquee } from "./components/Marquee";
import { HowItWorks } from "./components/HowItWorks";
import { Bento } from "./components/Bento";
import { Platform } from "./components/Platform";
import { Gallery } from "./components/Gallery";
import { CTA } from "./components/CTA";
import { Footer } from "./components/Footer";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="grain relative min-h-screen overflow-x-hidden">
        <Nav />
        <main>
          <Hero />
          <Marquee />
          <HowItWorks />
          <Platform />
          <Bento />
          <Gallery />
          <CTA />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
