"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { RESULT_SOURCE } from "@/lib/site";
import { coverScreenSizes, formatHr, type ImageName } from "@/lib/utils";
import { addSnap, holdAt } from "@/lib/snap";
import { Picture } from "../picture";

gsap.registerPlugin(ScrollTrigger);

const MQ_MOTION = "(prefers-reduced-motion: no-preference)";

type Props = {
  id: string;
  name: string;
  value: number;
  label: string;
  step: 1 | 2 | 3;
  /** pozadinska fotografija ekrana (samo prva brojka: pozornica i publika), jako zatamnjena */
  photo?: { img: ImageName; focus: string };
};

/**
 * Jedna velika brojka preko cijele širine, na svom ekranu. Odbrojava se vezano uz skrol dok ekran ulazi (desktop: klizne
 * preko prethodnog) i stigne do konačne brojke točno kad ekran sjedne; zatim zastoj (--pause, lib/snap.ts).
 * Podloga je sjaj koji raste od ekrana do ekrana (step 1 → 3). Prvi ekran je ujedno prijelaz iz rezultata: iza brojke je
 * jako zatamnjena fotografija pozornice i publike, koja na rubovima izblijedi u crno. Ispod brojke ime, opis i redak izvora.
 * Smanjeno kretanje / bez JS-a: konačna brojka, bez pina.
 */
export function BigNumber({ id, name, value, label, step, photo }: Props) {
  const ref = useRef<HTMLElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current;
    const el = numRef.current;
    if (!root || !el) return;
    const stage = root.querySelector<HTMLElement>(".big__stage") ?? root;
    const mm = gsap.matchMedia();
    mm.add(MQ_MOTION, () => {
      const state = { v: 0 };
      // od trenutka kad brojka uđe na dno ekrana do trenutka kad ekran sjedne (vrh na vrhu)
      const tween = gsap.fromTo(
        state,
        { v: 0 },
        {
          v: value,
          ease: "power2.out",
          onUpdate: () => {
            el.textContent = formatHr(state.v);
          },
          scrollTrigger: { trigger: el, start: "top bottom", endTrigger: root, end: "top top", scrub: true },
        },
      );
      const offSnap = addSnap(() => [{ ...holdAt(root, stage), name: `velika brojka: ${id}` }]);
      return () => {
        offSnap();
        tween.scrollTrigger?.kill();
        tween.kill();
        el.textContent = formatHr(value);
      };
    });
    return () => mm.revert();
  }, [id, value]);

  const final = formatHr(value);

  return (
    <article ref={ref} id={`rezultat-${id}`} className={`big big--${step}${photo ? " big--photo" : ""}`} aria-labelledby={`big-${id}`}>
      <div className="big__stage" data-stage-fit>
        {photo && (
          <div className="big__photo" style={{ "--focus": photo.focus } as React.CSSProperties} aria-hidden="true">
            <Picture name={photo.img} alt="" sizes={coverScreenSizes(photo.img)} className="big__picture" imgClassName="big__img" />
            <div className="grain" />
          </div>
        )}
        <p className="big__number">
          <span className="sr-only">{final}</span>
          {/* nevidljiva konačna brojka drži širinu dok se odbrojava */}
          <span className="big__sizer" aria-hidden="true">
            {final}
          </span>
          <span ref={numRef} className="big__count" aria-hidden="true">
            {final}
          </span>
        </p>
        <div className="big__meta">
          <h3 id={`big-${id}`} className="big__name">
            {name}
          </h3>
          <p className="big__label">{label}</p>
          <p className="source big__source">{RESULT_SOURCE}</p>
        </div>
      </div>
    </article>
  );
}
