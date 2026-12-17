"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HANDOFF_CLIENT } from "@/lib/site";
import { MQ_DESKTOP, MQ_MOBILE } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

/**
 * KLIJENTI → REZULTATI: ime „Hotel Phoenix“ ostaje na ekranu i postaje naslov prvog rezultata (jedan pokret, bez reza).
 *
 * Popis klijenata stane na Phoenixu (zadnji na popisu, veliko u sredini, vidi clients.tsx) i stoji u zastoju. Kad scena
 * Phoenixa krene ulaziti odozdo (klizne preko pinane pozornice klijenata, na svim veličinama ekrana), ovaj sloj
 * (fiksan, dekorativan) preuzme ime: ime ostane na ekranu gdje je stalo i smanji se na veličinu naslova; kad naslov
 * stigne do imena, ime nastavi s njim do mjesta naslova. Oba kraja se mjere uživo, pa je na početku sloj točno na
 * imenu iz popisa, a na kraju točno na naslovu, i zamjena se ne vidi. Dok sloj putuje, izvorno ime i naslov su skriveni
 * (html[data-handoff], globals.css), a sjaj imena iz popisa se gasi u boju naslova.
 * Isti font, rez, verzal i razmak slova (em) na oba kraja, pa se mijenja samo veličina (transform scale).
 * Kraj: scena Phoenixa sjedne (vrh na vrhu ekrana), na desktopu i na mobitelu.
 * Smanjeno kretanje: nema sloja (popis i naslov su obični tekst).
 */
export function PhoenixHandoff() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const item = document.querySelector<HTMLElement>("[data-handoff-from]");
    const from = item?.querySelector<HTMLElement>(".clients__name");
    const to = document.querySelector<HTMLElement>("[data-handoff-to]");
    const clients = document.getElementById("klijenti");
    const scene = to?.closest<HTMLElement>(".rs");
    if (!el || !item || !from || !to || !clients || !scene) return;
    const root = document.documentElement;
    const glow = el.querySelector<HTMLElement>(".lit__glow")!;
    // naslov sekcije („Rezultati“) iznad imena: ne prolazi kroz ime dok ono čeka, nego se pojavi kad se spoje
    const label = scene.querySelector<HTMLElement>(".rs__section");
    const ease = gsap.parseEase("power2.inOut");
    const mm = gsap.matchMedia();

    const run = () => {
      let on = false;
      const show = (v: boolean) => {
        if (v === on) return;
        on = v;
        root.toggleAttribute("data-handoff", v);
        gsap.set(el, { autoAlpha: v ? 1 : 0 });
      };
      // ime ostane na mjestu gdje je stalo u popisu i smanjuje se na veličinu naslova; scena Phoenixa dolazi odozdo,
      // a kad naslov stigne do imena, ime ide dalje zajedno s njim
      const stage = clients.querySelector<HTMLElement>(".clients__stage") ?? clients;
      const place = (p: number, span: number) => {
        if (p <= 0 || p >= 1) {
          if (label) gsap.set(label, { clearProps: "opacity" });
          return show(false);
        }
        const base = parseFloat(getComputedStyle(from).fontSize);
        if (el.style.fontSize !== `${base}px`) el.style.fontSize = `${base}px`;
        const a = from.getBoundingClientRect();
        const b = to.getBoundingClientRect();
        // mjesto imena u popisu u odnosu na pozornicu klijenata (ona stoji pinana dok scena Phoenixa klizne preko nje)
        const ya = a.top + a.height / 2 - stage.getBoundingClientRect().top;
        const yb = b.top + b.height / 2;
        // napredak u kojem naslov stiže do imena: do tada ime dobije veličinu i mjesto naslova po x
        const meet = Math.min(1, Math.max(1e-3, p + (yb - ya) / span));
        const e = ease(Math.min(1, p / meet));
        const fa = base * (Number(gsap.getProperty(item, "scale")) || 1);
        const fb = parseFloat(getComputedStyle(to).fontSize);
        const s = (fa + (fb - fa) * e) / base;
        gsap.set(el, { x: a.left + (b.left - a.left) * e, y: Math.min(ya, yb) - (el.offsetHeight * s) / 2, scale: s });
        gsap.set(glow, { opacity: 1 - e });
        if (label) gsap.set(label, { opacity: Math.min(1, Math.max(0, (ya - yb) / 80)) });
        show(true);
      };
      const st = ScrollTrigger.create({
        trigger: scene,
        start: "top bottom",
        end: "top top",
        onUpdate: (self) => place(self.progress, self.end - self.start),
        onRefresh: (self) => place(self.progress, self.end - self.start),
      });
      return () => {
        st.kill();
        show(false);
        if (label) gsap.set(label, { clearProps: "opacity" });
      };
    };

    mm.add(MQ_DESKTOP, run);
    mm.add(MQ_MOBILE, run);
    return () => mm.revert();
  }, []);

  return (
    <div ref={ref} className="handoff" aria-hidden="true">
      <span className="lit__base">{HANDOFF_CLIENT}</span>
      <span className="lit__glow">{HANDOFF_CLIENT}</span>
    </div>
  );
}
