"use client";

import { useEffect, useId, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CHART_H, CHART_W, areaPath, linePath } from "@/lib/chart";
import type { RESULTS } from "@/lib/site";
import { RESULT_SOURCE } from "@/lib/site";
import { formatHr } from "@/lib/utils";
import { MQ_DESKTOP, MQ_MOBILE } from "@/lib/motion";
import { addSnap, holdAt, pausePx, runPx } from "@/lib/snap";

gsap.registerPlugin(ScrollTrigger);

type Data = typeof RESULTS.phoenix | typeof RESULTS.terme;
type Props = { data: Data; size: "lg" | "sm"; children?: React.ReactNode; handoff?: boolean };

/**
 * Scena rezultata (Hotel Phoenix, Terme Jezerčica): samo brojke i graf, preko cijele širine (bez snimki analitike).
 * Desktop (sticky + scrub): dok scena klizne preko prethodne, siva linija „prije“ iscrta se nisko uz veliku brojku
 * „prije“; scena sjedne, a na skrol linija „poslije“ skoči na ISTOJ skali, brojka se odbroji do „poslije“ i pojavi se
 * množitelj. Zatim zastoj (--pause): ništa se ne miče, pa sljedeća scena klizne preko.
 * Mobitel: ista priča vezana uz skrol dok scena ulazi (od trenutka kad graf uđe u kadar); gotova je točno kad scena
 * sjedne, pa zastoj. Reduced motion: odmah konačno stanje.
 * Animira se samo transform i opacity (+ tekst brojke, kojoj širinu drži nevidljiva konačna vrijednost).
 */
export function ResultScene({ data, size, children, handoff }: Props) {
  const ref = useRef<HTMLElement>(null);
  const uid = useId().replace(/:/g, "");
  const { before, after } = data.series;
  const { axisMax, axisLabels } = data as { axisMax?: number; axisLabels?: readonly string[] };
  const max = axisMax ?? Math.max(...after, ...before) * 1.06;
  // linija „poslije“ kreće spljoštena na visinu linije „prije“, pa skoči na punu visinu
  const jumpFrom = Math.max(...before) / Math.max(...after);
  const label = `${data.name}: ${data.unit} kroz 30 dana, prije ukupno ${formatHr(data.before)}, poslije ${formatHr(data.after)} (${data.multiplier}). Obje krivulje na istoj skali.`;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const q = gsap.utils.selector(el);
    const count = q(".rs__count")[0] as HTMLElement;
    const state = { v: data.before };
    const write = () => (count.textContent = formatHr(state.v));

    /** Glavni dio priče: skok linije, odbrojavanje, množitelj. */
    const story = (tl: gsap.core.Timeline, at: number) =>
      tl
        .fromTo(q(".rs__before-num"), { opacity: 1 }, { opacity: 0, duration: 0.25, ease: "none" }, at)
        .fromTo(count, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none" }, at + 0.05)
        .fromTo(state, { v: data.before }, { v: data.after, duration: 1, ease: "power2.inOut", onUpdate: write }, at)
        .fromTo(q(".rs__after"), { opacity: 0 }, { opacity: 1, duration: 0.18, ease: "none" }, at)
        .fromTo(q(".rs__after"), { scaleY: jumpFrom }, { scaleY: 1, duration: 1, ease: "back.out(1.15)" }, at)
        .fromTo(q(".rs__mult"), { opacity: 0, scale: 0.82 }, { opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" }, at + 0.9)
        .fromTo(q(".rs__legend-after"), { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none" }, at + 0.9);

    const wipe = (tl: gsap.core.Timeline, at: number, duration: number) =>
      tl
        .fromTo(q(".rs__wipe"), { xPercent: -100 }, { xPercent: 0, duration, ease: "power1.inOut" }, at)
        .fromTo(q(".rs__wipe-inner"), { xPercent: 100 }, { xPercent: 0, duration, ease: "power1.inOut" }, at);

    const stage = q(".rs__stage")[0] as HTMLElement;
    // zastoj prvog rezultata je cilj poveznice „Rezultati“
    const nav = handoff ? ("rezultati" as const) : undefined;
    const mm = gsap.matchMedia();
    mm.add(MQ_DESKTOP, () => {
      // prilaz: dok scena klizne preko prethodne, iscrta se siva linija „prije“ (gotova kad scena sjedne)
      const approach = wipe(
        gsap.timeline({ scrollTrigger: { trigger: el, start: "top 75%", end: "top top", scrub: true } }),
        0,
        1,
      );
      // vožnja (--result-scroll-*): kratko stanje „prije“ (siva linija + 42.282), pa skok; iza nje zastoj
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: () => `+=${runPx(el, stage)}`, scrub: true, invalidateOnRefresh: true },
      });
      story(tl, 0.35).set({}, {}, 1.7);
      // snap: početak scene (stanje „prije“) i zastoj (množitelj i legenda na mjestu)
      const offSnap = addSnap(() => {
        const end = tl.scrollTrigger?.end ?? NaN;
        return [
          { y: tl.scrollTrigger?.start ?? NaN, name: `${data.id}: početak` },
          { y: end, end: end + pausePx(), name: `${data.id}: zastoj (priča gotova)`, nav },
        ];
      });
      return () => {
        offSnap();
        approach.scrollTrigger?.kill();
        approach.kill();
        tl.scrollTrigger?.kill();
        tl.kill();
        count.textContent = formatHr(data.after);
      };
    });
    mm.add(MQ_MOBILE, () => {
      // od trenutka kad graf uđe u kadar do trenutka kad scena sjedne: crta „prije“, skok, odbrojavanje, množitelj
      const tl = gsap.timeline({
        scrollTrigger: { trigger: q(".rs__chart")[0], start: "top bottom", endTrigger: el, end: "top top", scrub: true },
      });
      wipe(tl, 0, 0.7);
      story(tl, 0.55);
      const offSnap = addSnap(() => [{ ...holdAt(el, stage), name: `${data.id}: zastoj`, nav }]);
      return () => {
        offSnap();
        tl.scrollTrigger?.kill();
        tl.kill();
        count.textContent = formatHr(data.after);
      };
    });
    return () => mm.revert();
  }, [data, jumpFrom, handoff]);

  return (
    <article ref={ref} id={`rezultat-${data.id}`} className={`rs rs--${size}`} aria-labelledby={`rs-${data.id}`}>
      <div className="rs__stage" data-stage-fit>
        <div className="rs__grid wrap">
          <header className="rs__head">
            {children}
            <h3 id={`rs-${data.id}`} className="rs__name">
              {/* Phoenix: ime stiže iz popisa klijenata (components/phoenix-handoff.tsx) i ovdje se smiri */}
              <span className="rs__name-text" data-handoff-to={handoff || undefined}>
                {data.name}
              </span>
            </h3>
            <p className="rs__sub">Prije i poslije</p>
          </header>

          <div className="rs__figure">
            <p className="rs__numline">
              <span className="sr-only">
                S {formatHr(data.before)} na {formatHr(data.after)} {data.unit}, {data.multiplier}
              </span>
              <span className="rs__num" aria-hidden="true">
                <span className="rs__sizer">{formatHr(data.after)}</span>
                <span className="rs__before-num">{formatHr(data.before)}</span>
                <span className="rs__count">{formatHr(data.after)}</span>
              </span>
              <span className="rs__unit" aria-hidden="true">
                {data.unit}
              </span>
            </p>
            <p className="rs__mult" aria-hidden="true">
              {data.multiplier}
            </p>
          </div>

          <figure className="rs__chart">
            <div className="rs__plot" role="img" aria-label={label}>
              {axisLabels && (
                <div className="rs__axis" aria-hidden="true">
                  {axisLabels.map((t, i) => (
                    <span key={t} style={{ top: `${(i / (axisLabels.length - 1)) * 100}%` }}>
                      {t}
                    </span>
                  ))}
                </div>
              )}
              <div className="rs__layers" aria-hidden="true">
                <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} preserveAspectRatio="none" className="rs__svg" focusable="false">
                  {(axisLabels ?? ["", "", ""]).map((_, i, a) => (
                    <line
                      key={i}
                      x1="0"
                      x2={CHART_W}
                      y1={(i / (a.length - 1)) * CHART_H}
                      y2={(i / (a.length - 1)) * CHART_H}
                      className={i === a.length - 1 ? "rs__base" : "rs__gridline"}
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                </svg>
                <div className="rs__wipe">
                  <div className="rs__wipe-inner">
                    <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} preserveAspectRatio="none" className="rs__svg" focusable="false">
                      <path d={areaPath(before, max, CHART_W, CHART_H, 0)} className="rs__area-before" />
                      <path d={linePath(before, max, CHART_W, CHART_H, 0)} className="rs__line-before" vectorEffect="non-scaling-stroke" />
                    </svg>
                  </div>
                </div>
                <div className="rs__after">
                  <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} preserveAspectRatio="none" className="rs__svg" focusable="false">
                    <defs>
                      <linearGradient id={`fill-${uid}`} x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" stopColor="var(--accent-fill-strong)" />
                        <stop offset="1" stopColor="var(--accent-fill-none)" />
                      </linearGradient>
                    </defs>
                    <path d={areaPath(after, max, CHART_W, CHART_H, 0)} fill={`url(#fill-${uid})`} />
                    <path d={linePath(after, max, CHART_W, CHART_H, 0)} className="rs__line-after" vectorEffect="non-scaling-stroke" />
                  </svg>
                </div>
              </div>
              <div className="rs__x" aria-hidden="true">
                <span>1. dan</span>
                <span>30. dan</span>
              </div>
            </div>
            <figcaption className="rs__legend">
              <span className="legend legend--before">
                <i aria-hidden="true" /> Prije <span className="rs__legend-num">{formatHr(data.before)}</span> {data.unit}
              </span>
              <span className="legend legend--after rs__legend-after">
                <i aria-hidden="true" /> Poslije <span className="num">{formatHr(data.after)}</span> {data.unit}
              </span>
              <span className="rs__note">
                <span>Obje krivulje su na istoj skali.</span>
                <span className="source">{RESULT_SOURCE}</span>
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </article>
  );
}
