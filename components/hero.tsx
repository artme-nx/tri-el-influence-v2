"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Picture } from "./picture";
import { HeroLogo, LOGO_D, LOGO_VIEWBOX, RIGHT_STROKE } from "./hero-logo";
import { DRAW_END, logoDrawer } from "@/lib/logo-draw";
import { FEED, HERO, PHOTOS } from "@/lib/site";
import { INTRO_EVENT, MQ_REDUCE } from "@/lib/motion";
import { addSnap, labelY, pausePx, runPx } from "@/lib/snap";
import { IntroPlayer, pickSet } from "@/lib/intro-player";
import INTRO from "@/lib/intro.json";

gsap.registerPlugin(ScrollTrigger);

/**
 * Raspored uvoda u visinama ekrana skrola (desktop plan od PLAN vh; mobitel ima isti raspored u kraćem skrolu,
 * --hero-scroll-sm). Udio vremenske crte = vh / PLAN. Vožnja završava točno kad uđe zadnji tekst; iza nje heroj stoji
 * u zastoju (--pause, lib/snap.ts), a onda klijenti kliznu preko njega.
 *     2–78   logo se crta kao Klingov klip (lib/logo-draw.ts, kadrovi klipa 0–89), natpis slijeva nadesno
 *    79–95   kratki bljesak sjaja preko gotovog loga
 *    98–140  logo izblijedi kao cjelina; desna okomita u istom trenutku postane crta okvira (bez dvostrukog ruba),
 *            ode u sredinu i naraste u okvir 9 : 16
 *            (na 116 vh u navigaciji se pojave logo i stavke)
 *   137–218  feed u okviru, listanje prema gore sve brže, na kraju naglo stane na zebri (kratki ease-out)
 *   218–299  oko okvira se pojavi mutna zebra, u okviru Helena napravi dva-tri koraka (kadrovi na canvasu)
 *   300–375  tekst: naslov, podnaslov, 700+ i 10,4 mil., svaki u svom trenutku, 22 vh jedan od drugog
 *   375–     zastoj (60svh), pa klijenti kliznu preko (17. 12.: prije je ovdje bilo 15 vh zadržavanja)
 */
const PLAN = 375;
const v = (vh: number) => vh / PLAN;
const DRAW_AT = v(2);
const DRAW_LEN = v(76);
const BLOOM_AT = v(79);
const BLOOM_PEAK = v(85);
const BLOOM_END = v(95);
const LINE_AT = v(98);
const NAV_AT = v(116);
const FRAME_AT = v(122);
const FRAME_END = v(140);
const FEED_IN = v(137);
const FEED_AT = v(144.5);
const FEED_END = v(218);
const BG_AT = v(218);
const WALK_AT = v(224);
const TEXT_AT = v(297);
/** Tekst: svaki element ulazi ENTER vh, sljedeći tek TEXT_GAP vh kasnije (jasna pauza između). */
const TEXT_GAP = v(22);
const ENTER = v(9);
/**
 * Koraci uvoda za snap (lib/snap.ts): logo gotov (bljesak je prošao, crta još nije krenula), feed stao na zebri,
 * naslov se pojavio. Sav tekst na mjestu = kraj vožnje, iza njega je zastoj heroja.
 */
const SNAP = { logo: v(96), feed: v(219), naslov: v(314) };

/**
 * Brzina feeda: raste do sredine dijela, ostaje velika, pa se u zadnjih 12 % zaustavi (palac pusti feed).
 * Brzina je neprekinuta; položaj je njezin integral (0 → 1).
 */
const A = 0.5;
const B = 0.88;
const C = 1 - B;
const VMAX = 1 / (A / 2 + (B - A) + C / 3);
const feedEase = (t: number) =>
  t < A
    ? (VMAX * t * t) / (2 * A)
    : t < B
      ? VMAX * (A / 2 + t - A)
      : VMAX * (A / 2 + (B - A) + (C * (1 - (1 - (t - B) / C) ** 3)) / 3);

/** Mutna pozadina u mjerilu okvira (u visinama okvira): poravnata je s kadrom u okviru, kao na posteru. */
const BG_VARS = {
  "--bg-x": ((INTRO.background.x0 - INTRO.crop.x0) / INTRO.crop.h).toFixed(4),
  "--bg-y": ((INTRO.background.y0 - INTRO.crop.y0) / INTRO.crop.h).toFixed(4),
  "--bg-w": (INTRO.background.w / INTRO.crop.h).toFixed(4),
  "--bg-h": (INTRO.background.h / INTRO.crop.h).toFixed(4),
} as React.CSSProperties;

/** Okvir je ~44vh (desktop) ili ~40vh širok; pozadina 2,7 visine okvira. */
const FRAME_SIZES = "(min-width: 64rem) and (min-aspect-ratio: 5/4) 44vh, 40vh";
const BG_SIZES = "(min-width: 64rem) and (min-aspect-ratio: 5/4) 212vh, 190vh";

/** Navigacija: logo i stavke (true) ili samo Kontakt (false). */
function announce(on: boolean) {
  const root = document.documentElement;
  const next = on ? "otkriven" : "skriven";
  if (root.dataset.intro === next) return;
  root.dataset.intro = next;
  window.dispatchEvent(new CustomEvent(INTRO_EVENT, { detail: on }));
}

/**
 * HERO — uvod u kodu, vođen skrolom, crno-bijel. Poruka: svi listaju, a na ovome stanu.
 * Logo (SVG) se nacrta, njegova desna crta naraste u okvir mobitela, u okviru se vrti feed fotografija, feed stane
 * na Heleni na zebri, ona napravi dva-tri koraka (canvas, lib/intro-player.ts), pa se pojavi naslov.
 * Pozornica je pinana (position: sticky), jedna GSAP vremenska crta sa scrubom. Animiraju se samo SVG potezi,
 * prozirnost, transform i canvas.
 * Smanjeno kretanje i bez JS-a: bez pina, odmah završno stanje (mutna zebra, okvir sa zadnjim kadrom hoda, tekst).
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // feed i canvas postoje samo s pokretom (bez pokreta se te slike ni ne učitavaju); null = upit još nije pročitan
  const [motion, setMotion] = useState<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia(MQ_REDUCE);
    const update = () => setMotion(!mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const section = ref.current;
    const canvas = canvasRef.current;
    if (!section || motion === null) return;
    if (!motion) {
      announce(true);
      return;
    }
    if (!canvas) return;
    const q = gsap.utils.selector(section);
    const stage = q(".hero__stage")[0] as HTMLElement;
    const frame = q(".hero__frame")[0] as HTMLElement;
    const logo = section.querySelector<SVGSVGElement>(".hero__logo")!;
    const [edgeL, edgeR] = q(".hero__edge--l, .hero__edge--r") as HTMLElement[];
    const edgeT = q(".hero__edge--t")[0] as HTMLElement;
    const drawLogo = logoDrawer(logo);
    const shape = logo.querySelector<SVGPathElement>(".logo-shape")!;
    const player = new IntroPlayer(canvas, pickSet(frame.getBoundingClientRect().width));

    // položaj desne crte loga u koordinatama okvira (mjeri se pri svakom osvježavanju, npr. promjeni veličine)
    const g = { fw: 1, fh: 1, sx: 0, sy: 0, sw: 1, sh: 1, lw: 1 };
    const measure = () => {
      const f = frame.getBoundingClientRect();
      const l = logo.getBoundingClientRect();
      const s = l.width / LOGO_VIEWBOX[2];
      g.fw = f.width;
      g.fh = f.height;
      g.sx = l.left + (RIGHT_STROKE.x - LOGO_VIEWBOX[0]) * s - f.left;
      g.sy = l.top + (RIGHT_STROKE.y - LOGO_VIEWBOX[1]) * s - f.top;
      g.sw = RIGHT_STROKE.w * s;
      g.sh = RIGHT_STROKE.h * s;
      g.lw = edgeT.offsetHeight || 1;
    };
    measure();

    // frame: kadar hoda na canvasu; draw: kadar Klingova klipa za crtanje loga (0 → DRAW_END)
    const state = { frame: 0, draw: 0 };
    let drawn = -1;
    /**
     * Zamjena desne okomite loga crtom okvira: u istom kadru (isti uvjet, isto mjesto u kodu) oblik loga izgubi I,
     * a desna crta okvira se pojavi točno na njegovu mjestu, u istoj boji. Nikad nisu vidljive obje, pa nema
     * dvostrukog ruba. Lijeva crta okvira do FRAME_AT leži točno ispod desne, pa se pojavi tek kad se razdvoje.
     * Vidljivošću tih crta i oblikom upravlja samo ova funkcija (ne GSAP), pa skrol natrag vraća isto stanje.
     */
    let handed: boolean | null = null;
    let split: boolean | null = null;
    const show = (el: HTMLElement, on: boolean) => {
      el.style.opacity = on ? "1" : "0";
      el.style.visibility = on ? "inherit" : "hidden";
    };
    const handoff = (t: number) => {
      const h = t >= LINE_AT;
      const sp = t >= FRAME_AT;
      if (h !== handed) {
        handed = h;
        shape.setAttribute("d", h ? LOGO_D.rest : LOGO_D.full);
        show(edgeR, h);
      }
      if (sp !== split) {
        split = sp;
        show(edgeL, sp);
      }
    };
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: "top top",
        // vožnja = --hero-scroll; iza nje zastoj i prekrivanje (visina sekcije, globals.css)
        end: () => `+=${runPx(section, stage)}`,
        // bez dodatnog kašnjenja: Lenis već izglađuje skrol, pa je tekst na mjestu točno kad heroj sjedne u zastoj
        scrub: true,
        invalidateOnRefresh: true,
        onRefreshInit: measure,
      },
      onUpdate: () => {
        player.setFrame(state.frame);
        handoff(tl.time());
        if (state.draw !== drawn) drawLogo((drawn = state.draw));
        announce(tl.progress() >= NAV_AT);
      },
    });
    const after = { immediateRender: false };
    const enter = { autoAlpha: 1, y: 0, duration: ENTER, ease: "power2.out" };
    /**
     * Okomite crte okvira se pomiču i mijenjaju veličinu kroz left/top/width/height (u px okvira), ne kroz transform:
     * crta od 1 px rastegnuta transformom na širinu I-a preglednik iscrta kao razvučenu sliku (mutan rub uz crtu),
     * a ovako je u svakom kadru oštra. Desna crta zato ne stoji uz desni rub (right: auto), nego na left.
     */
    const mid = () => g.fw / 2 - g.lw / 2;
    // bez zaokruživanja na cijele px (GSAP to inače radi za left/width): pomak ide po pikselima zaslona
    const px = { autoRound: false };
    gsap.set(edgeR, { right: "auto", bottom: "auto" });

    // 1. logo se crta (kadrovi klipa vezani uz skrol), pa kratki bljesak sjaja preko gotovog loga
    tl.fromTo(q(".hero__cue"), { autoAlpha: 1 }, { autoAlpha: 0, duration: v(4) }, 0)
      .fromTo(state, { draw: 0 }, { draw: DRAW_END, duration: DRAW_LEN }, DRAW_AT)
      .fromTo(q(".hero__bloom"), { autoAlpha: 0 }, { autoAlpha: 1, duration: BLOOM_PEAK - BLOOM_AT, ease: "sine.out" }, BLOOM_AT)
      .fromTo(
        q(".hero__bloom"),
        { autoAlpha: 1 },
        { autoAlpha: 0, duration: BLOOM_END - BLOOM_PEAK, ease: "sine.inOut", ...after },
        BLOOM_PEAK,
      );

    // 2. logo izblijedi kao cjelina (jedna prozirnost za cijeli svg: oblik, maska, svjetlo); desna crta postane
    //    okvir (zamjena u handoff), iz pune boje loga prijeđe u boju okvira
    tl.fromTo(logo, { autoAlpha: 1 }, { autoAlpha: 0, duration: v(12), ...after }, LINE_AT)
      .fromTo(
        edgeR,
        { "--edge-solid": 1 },
        { "--edge-solid": 0, duration: FRAME_AT - LINE_AT, ease: "power1.inOut", ...after },
        LINE_AT,
      )
      .fromTo(
        edgeR,
        { left: () => g.sx, top: () => g.sy, width: () => g.sw, height: () => g.sh },
        { left: mid, top: 0, width: () => g.lw, height: () => g.fh, duration: FRAME_AT - LINE_AT, ease: "power2.inOut", ...px },
        LINE_AT,
      )
      .fromTo(edgeL, { left: mid }, { left: 0, duration: FRAME_END - FRAME_AT, ease: "power2.inOut", ...px, ...after }, FRAME_AT)
      .fromTo(
        edgeR,
        { left: mid },
        { left: () => g.fw - g.lw, duration: FRAME_END - FRAME_AT, ease: "power2.inOut", ...px, ...after },
        FRAME_AT,
      )
      .fromTo(
        q(".hero__edge--t, .hero__edge--b"),
        { autoAlpha: 0, scaleX: 0 },
        { autoAlpha: 1, scaleX: 1, duration: FRAME_END - FRAME_AT, ease: "power2.inOut" },
        FRAME_AT,
      );

    // 3. feed
    tl.fromTo(q(".hero__feed"), { autoAlpha: 0 }, { autoAlpha: 1, duration: FEED_AT - FEED_IN }, FEED_IN).fromTo(
      q(".hero__feed"),
      { yPercent: 0 },
      { yPercent: -100 * FEED.length, duration: FEED_END - FEED_AT, ease: feedEase },
      FEED_AT,
    );

    // 4. mutna zebra oko okvira, hod
    tl.fromTo(q(".hero__bg"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, BG_AT).fromTo(
      state,
      { frame: 0 },
      { frame: INTRO.count - 1, duration: TEXT_AT - WALK_AT },
      WALK_AT,
    );

    // 5. tekst: naslov (redak po redak), podnaslov, 700+, 10,4 mil. — svaki u svom trenutku skrola, s pauzom između
    const [fig1, fig2] = q(".hero__fig");
    tl.fromTo(q(".hero__scrim"), { autoAlpha: 0 }, { autoAlpha: 1, duration: v(16) }, TEXT_AT)
      .fromTo(q(".hero__line"), { autoAlpha: 0, y: 28 }, { ...enter, stagger: v(4) }, TEXT_AT + v(3))
      .fromTo(q(".hero__lead"), { autoAlpha: 0, y: 18 }, enter, TEXT_AT + v(3) + TEXT_GAP)
      .fromTo(fig1, { autoAlpha: 0, y: 24 }, enter, TEXT_AT + v(3) + 2 * TEXT_GAP)
      .fromTo(fig2, { autoAlpha: 0, y: 24 }, enter, TEXT_AT + v(3) + 3 * TEXT_GAP)
      .set({}, {}, 1);
    Object.entries(SNAP).forEach(([name, at]) => tl.addLabel(name, at));
    const offSnap = addSnap(() => [
      { y: tl.scrollTrigger?.start ?? NaN, name: "heroj: početak" },
      ...Object.keys(SNAP).map((name) => ({ y: labelY(tl, name), name: `heroj: ${name}` })),
      { y: tl.scrollTrigger?.end ?? NaN, end: (tl.scrollTrigger?.end ?? NaN) + pausePx(), name: "heroj: zastoj (sav tekst)" },
    ]);

    player.setFrame(0);
    handoff(tl.time());
    drawLogo((drawn = state.draw));
    announce(tl.progress() >= NAV_AT);
    return () => {
      offSnap();
      tl.scrollTrigger?.kill();
      tl.kill();
      gsap.set([edgeL, edgeR, logo], { clearProps: "all" });
      player.destroy();
    };
  }, [motion]);

  return (
    <section ref={ref} id="top" className="hero" aria-labelledby="hero-naslov" style={BG_VARS}>
      <div className="hero__stage">
        <div className="hero__scene" aria-hidden="true">
          <div className="hero__bg">
            <Picture
              name={PHOTOS.hero.backdrop}
              alt=""
              sizes={BG_SIZES}
              className="hero__bg-picture"
              imgClassName="hero__bg-img"
            />
          </div>
          <div className="hero__frame">
            <div className="hero__screen">
              <Picture
                name={PHOTOS.hero.still}
                alt=""
                sizes={FRAME_SIZES}
                className="hero__still"
                imgClassName="hero__still-img"
              />
              {motion && (
                <div className="hero__feed">
                  {FEED.map((name, i) => (
                    <div key={name} className="hero__card" style={{ "--i": i } as React.CSSProperties}>
                      <Picture name={name} alt="" sizes={FRAME_SIZES} loading="eager" imgClassName="hero__card-img" />
                    </div>
                  ))}
                  <div className="hero__card" style={{ "--i": FEED.length } as React.CSSProperties}>
                    <canvas ref={canvasRef} className="hero__canvas" />
                  </div>
                </div>
              )}
            </div>
            <span className="hero__edge hero__edge--l" />
            <span className="hero__edge hero__edge--r" />
            <span className="hero__edge hero__edge--t" />
            <span className="hero__edge hero__edge--b" />
          </div>
          <div className="grain" />
          <HeroLogo />
          <div className="hero__scrim" />
        </div>

        <div className="hero__copy">
          <h1 id="hero-naslov" className="hero__title" aria-label={HERO.title}>
            {HERO.titleLines.map((line, i) => (
              <span key={line} className="hero__line" aria-hidden="true">
                {line}
                {i < HERO.titleLines.length - 1 ? " " : ""}
              </span>
            ))}
          </h1>
          <p className="hero__lead">{HERO.lead}</p>
          {/* PRIJEDLOG: brojke (još se dorađuju s klijentom). NE pisati „koji nam vjeruju“. */}
          <div className="hero__figs">
            {HERO.stats.map((s) => (
              // s.proposal → PRIJEDLOG: drugi broj (10,4 mil.) čeka potvrdu klijenta
              <p key={s.id} className="hero__fig" data-proposal={s.proposal || undefined}>
                <span className="hero__number">{s.number}</span>
                <span className="hero__stat">{s.text}</span>
              </p>
            ))}
          </div>
        </div>

        <span className="hero__cue" aria-hidden="true" />
      </div>
    </section>
  );
}
