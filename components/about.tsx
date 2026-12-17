"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ABOUT } from "@/lib/site";
import { addSnap, cssPx, pausePx, topY } from "@/lib/snap";

gsap.registerPlugin(ScrollTrigger);

const MQ_MOTION = "(prefers-reduced-motion: no-preference)";

/**
 * O NAMA — TRI TRAKE (17. 12.): svaka tvrdnja je traka preko cijele širine, jedna ispod druge, u tri nijanse obitelji
 * plohe od najtamnije do najsvjetlije (--about-band-1/2/3; traka 1 je boja kadra PAŽNJA). U traci: brojka 01–03
 * (Anton, svijetla i prozirnija), tvrdnja (Newsreader) i opis (Outfit). Desktop: brojka lijevo, tvrdnja u sredini, opis
 * desno, sve tri trake zajedno jedan ekran. Mobitel: jedno ispod drugoga. Naslov „O nama“ stoji u prvoj traci.
 * Ulazak, vezano uz skrol: pozornica sjedne na vrh dok kadar PAŽNJA još stoji ispod, a trake uđu jedna po jedna SA
 * STRANE (1 slijeva, 2 zdesna, 3 slijeva), svaka preko cijelog ekrana, za --about-in skrola. Kad su sve tri na mjestu,
 * kreće zastoj (--pause, lib/snap.ts), pa Kontakt gurne sekciju gore. Uz smanjeno kretanje trake stoje na mjestu.
 */
export function About() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const q = gsap.utils.selector(root);
    const mm = gsap.matchMedia();
    mm.add(MQ_MOTION, () => {
      const stage = q(".about__stage")[0] as HTMLElement;
      const title = q(".about__title")[0] as HTMLElement;
      const bands = q(".about__band") as HTMLElement[];
      // pomak u px (širina pozornice): naslov putuje zajedno s prvom trakom, a nije širok kao ona
      const away = (side: number) => () => side * stage.clientWidth;
      const tl = gsap.timeline({
        defaults: { ease: "power2.out", duration: 1, immediateRender: true },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: () => `+=${cssPx("--about-in")}`,
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
      bands.forEach((band, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        tl.fromTo(i === 0 ? [band, title] : band, { x: away(side) }, { x: 0 }, i);
      });
      // zastoj: sve tri trake na mjestu (cilj poveznice „O nama“); viša pozornica se zatim slobodno odskrola
      const offSnap = addSnap(() => {
        const y = topY(root) + cssPx("--about-in");
        const rest = Math.max(0, stage.offsetHeight - window.innerHeight);
        return [{ y, end: y + pausePx() + rest, free: rest > 2, name: "o nama: zastoj (tri trake)", nav: "o-nama" }];
      });
      return () => {
        offSnap();
        tl.scrollTrigger?.kill();
        tl.kill();
        gsap.set([title, ...bands], { clearProps: "transform" });
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={ref} id="o-nama" className="about" aria-labelledby="o-nama-naslov">
      <div className="about__stage" data-stage-fit>
        <h2 id="o-nama-naslov" className="section-title about__title wrap">
          O nama
        </h2>
        {/* Tri tvrdnje (tekst u lib/site.ts → ABOUT); redoslijed 01–03 kao u zadanom tekstu */}
        <ol className="about__bands">
          {ABOUT.claims.map((c, i) => (
            <li key={c.title} className={`about__band about__band--${i + 1}`}>
              <div className="about__row wrap">
                <span className="about__no" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="about__claim">{c.title}</h3>
                <p className="about__text">{c.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
