"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { GALERIJA, bigResult } from "@/lib/site";
import { formatHr } from "@/lib/utils";
import { addSnap, coverPx, pausePx, topY } from "@/lib/snap";
import { Picture } from "../picture";

gsap.registerPlugin(ScrollTrigger);

const MQ_MOTION = "(prefers-reduced-motion: no-preference)";

/**
 * GALERIJA kadar 1 · U MORU SADRŽAJA — DVIJE PLOČE (17. 12.). Lijeva ploča nosi rečenicu i brojku Ivice, desna gotov
 * plakat klijentice (poster-mikrofon-prozor) CIJELI (contain, bez izreza i zuma). Obje su boje pozadine sekcije.
 * Ulazak, vezano uz skrol: pozornica sjedne na vrh ekrana dok prethodni ekran (velika brojka) još stoji pinan, a ploče
 * uđu ISTOVREMENO preko njega: lijeva odozgo prema dolje, desna odozdo prema gore (mobitel: gornja s tekstom odozgo,
 * donja s plakatom odozdo). Spoje se bez razmaka točno kad počinje zastoj (--pause, lib/snap.ts); ulazak traje
 * --cover skrola (kao klizanje svake druge sekcije). Izlaz je uobičajen: kadar Događaji klizne preko spojenih ploča.
 * Uz smanjeno kretanje (i bez JS-a) ploče stoje na mjestu, bez pina.
 */
export function Pogled() {
  const ref = useRef<HTMLDivElement>(null);
  const { pogled } = GALERIJA;
  const stat = bigResult("ivica");

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const q = gsap.utils.selector(root);
    const mm = gsap.matchMedia();
    mm.add(MQ_MOTION, () => {
      const [copy, art] = q(".pogled__half") as HTMLElement[];
      // fromTo: početne vrijednosti su zadane, pa ih osvježavanje ScrollTriggera ne može pročitati iz krivog stanja
      const tl = gsap.timeline({
        defaults: { ease: "power1.out", duration: 1 },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: () => `+=${coverPx()}`,
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
      tl.fromTo(copy, { yPercent: -100 }, { yPercent: 0 }, 0).fromTo(art, { yPercent: 100 }, { yPercent: 0 }, 0);
      // zastoj: ploče su se spojile (cilj poveznice „Galerija“)
      const offSnap = addSnap(() => {
        const y = topY(root) + coverPx();
        return [{ y, end: y + pausePx(), name: "galerija: kadar 1 (ploče spojene)", nav: "galerija" }];
      });
      return () => {
        offSnap();
        tl.scrollTrigger?.kill();
        tl.kill();
        gsap.set([copy, art], { clearProps: "transform" });
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <div ref={ref} className="kadar kadar--pogled">
      <div className="pogled">
        <div className="pogled__half pogled__half--copy">
          <div className="pogled__copy">
            {/* prijelomi su zadani (lib/site.ts → GALERIJA.pogled.lines), svaki redak je svoj blok */}
            <p className="pogled__lead">
              {pogled.lines.map((l, i) => (
                <span key={l} className="pogled__line">
                  {l}
                  {i < pogled.lines.length - 1 ? " " : ""}
                </span>
              ))}
            </p>
            <p className="pogled__stat">
              {formatHr(stat.value)} {stat.label}
            </p>
          </div>
        </div>
        <div className="pogled__half pogled__half--art">
          <figure className="pogled__poster">
            <Picture
              name={pogled.img}
              alt={pogled.alt}
              sizes="(min-width: 64rem) min(64svh, 46vw), min(92vw, 46svh)"
              className="pogled__picture"
              imgClassName="pogled__img"
              loading="eager"
            />
          </figure>
        </div>
      </div>
    </div>
  );
}
