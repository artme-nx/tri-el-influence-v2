import { SiteNav } from "@/components/site-nav";
import { Ticker } from "@/components/ticker";
import { Hero } from "@/components/hero";
import { Clients } from "@/components/clients";
import { Results } from "@/components/results/results";
import { Gallery } from "@/components/gallery";
import { About } from "@/components/about";
import { Contact } from "@/components/contact";
import { Footer } from "@/components/footer";
import { ScrollRefresh } from "@/components/scroll-refresh";
import { PhoenixHandoff } from "@/components/phoenix-handoff";
import { SectionSnap } from "@/components/section-snap";

// V2 redoslijed: ULAZ → HERO → KLIJENTI → REZULTATI → TRI BROJKE → GALERIJA (kadrovi 1–3) → O NAMA → KONTAKT
// → footer. ULAZ je u SiteNav, TRI BROJKE su unutar sekcije Rezultati.
export default function Home() {
  return (
    <>
      <SiteNav />
      <Ticker />
      <PhoenixHandoff />
      <main id="sadrzaj">
        <Hero />
        <Clients />
        <Results />
        <Gallery />
        <About />
        <Contact />
      </main>
      <Footer />
      <ScrollRefresh />
      <SectionSnap />
    </>
  );
}
