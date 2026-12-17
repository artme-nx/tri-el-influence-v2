"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Monogram } from "./monogram";
import { Wordmark } from "./wordmark";
import { getLenis, scrollToId } from "./smooth-scroll";
import { NAV, type NavId } from "@/lib/site";
import { asset } from "@/lib/utils";
import { INTRO_EVENT, session } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

const STORE = "tei-nav-v2";
const ALWAYS = NAV.filter((n) => n.always).map((n) => n.id) as NavId[];

/**
 * NAVIGACIJA
 * 1. Na početku (uvod heroja: logo se crta na crnom) navigacija ima samo Kontakt.
 * 2. Kad desna crta loga u heroju naraste u okvir ekrana (heroj javlja INTRO_EVENT), gore lijevo se pojave monogram
 *    i natpis loga (prozirnost i blagi pomak iz smjera sredine, kao da je logo otišao u kut), a u istom trenutku i
 *    ostale stavke. Skrolom natrag do loga navigacija se opet svede na Kontakt.
 * 3. Stavke su zaključane (aria-disabled) dok posjetitelj prvi put ne dođe do sekcije; tada se „upale“
 *    s kratkim bljeskom. Kontakt je klikabilan od prve sekunde. Otključano se pamti u sessionStorage.
 * Smanjeno kretanje, bez JS-a i podstranice: logo i stavke su odmah vidljivi.
 */
export function SiteNav({ home = true }: { home?: boolean }) {
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  const [entered, setEntered] = useState(!home);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unlocked, setUnlocked] = useState<ReadonlySet<NavId>>(
    () => new Set<NavId>(home ? ALWAYS : NAV.map((n) => n.id)),
  );
  const [flashing, setFlashing] = useState<ReadonlySet<NavId>>(() => new Set());
  const [active, setActive] = useState<NavId | null>(null);
  const unlockedRef = useRef(unlocked);
  const restoreFocus = useRef(true);

  // ───────── Logo i stavke prate uvod heroja (pojave se kad crta loga postane okvir) ─────────
  useEffect(() => {
    if (!home) return;
    const onIntro = (e: Event) => setEntered(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener(INTRO_EVENT, onIntro);
    // heroj je možda već javio stanje (zapisano na <html data-intro>)
    const now = document.documentElement.dataset.intro;
    if (now) setEntered(now === "otkriven");
    return () => window.removeEventListener(INTRO_EVENT, onIntro);
  }, [home]);

  // ───────── Otključavanje i aktivna stavka ─────────
  const unlock = useCallback((id: NavId, withFlash: boolean) => {
    if (unlockedRef.current.has(id)) return;
    const next = new Set(unlockedRef.current).add(id);
    unlockedRef.current = next;
    setUnlocked(next);
    session.set(STORE, JSON.stringify([...next]));
    if (!withFlash) return;
    setFlashing((f) => new Set(f).add(id));
    window.setTimeout(
      () =>
        setFlashing((f) => {
          const n = new Set(f);
          n.delete(id);
          return n;
        }),
      1100,
    );
  }, []);

  useEffect(() => {
    if (!home) return;
    // povratak u istoj sesiji: što je već otključano, ostaje otključano (bez bljeska)
    const start = new Set<NavId>(ALWAYS);
    try {
      const saved = JSON.parse(session.get(STORE) ?? "[]");
      if (Array.isArray(saved)) saved.forEach((id) => NAV.some((n) => n.id === id) && start.add(id));
    } catch {
      /* oštećen zapis — kreće se ispočetka */
    }
    // stranica otvorena usred skrola: sve iznad trenutnog položaja je već „viđeno“
    NAV.forEach((n) => {
      const el = document.getElementById(n.id);
      if (el && el.getBoundingClientRect().top < window.innerHeight * 0.7) start.add(n.id);
    });
    unlockedRef.current = start;
    setUnlocked(start);
    session.set(STORE, JSON.stringify([...start]));

    const triggers = NAV.flatMap((n) => {
      const el = document.getElementById(n.id);
      if (!el) return [];
      return [
        ScrollTrigger.create({ trigger: el, start: "top 70%", onEnter: () => unlock(n.id, true) }),
        ScrollTrigger.create({
          trigger: el,
          start: "top 50%",
          end: "bottom 50%",
          onToggle: (self) => setActive((cur) => (self.isActive ? n.id : cur === n.id ? null : cur)),
        }),
      ];
    });
    return () => triggers.forEach((t) => t.kill());
  }, [home, unlock]);

  // pozadina navigacije nakon skrolanja
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // mobilni izbornik: zaključaj skrol, Esc zatvara, fokus se vraća na gumb
  useEffect(() => {
    if (!menuOpen) return;
    const lenis = getLenis();
    lenis?.stop();
    document.documentElement.classList.add("has-dialog");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    restoreFocus.current = true;
    requestAnimationFrame(() => document.querySelector<HTMLElement>("#mobilni-izbornik [href]")?.focus());
    const btn = menuBtnRef.current;
    return () => {
      lenis?.start();
      document.documentElement.classList.remove("has-dialog");
      window.removeEventListener("keydown", onKey);
      if (restoreFocus.current) btn?.focus();
    };
  }, [menuOpen]);

  const prefix = home ? "" : asset("/");
  const homeHref = home ? "#top" : asset("/");

  const fromMenu = (e: React.MouseEvent<HTMLAnchorElement>, id: NavId) => {
    restoreFocus.current = false;
    setMenuOpen(false);
    if (!home) return;
    e.preventDefault();
    // pričekaj da se izbornik zatvori i Lenis ponovno pokrene
    requestAnimationFrame(() => scrollToId(id));
  };

  const item = (n: (typeof NAV)[number], variant: "nav" | "menu") => {
    const on = unlocked.has(n.id);
    const cls = [
      variant === "nav" ? "nav__link" : "menu__link",
      on ? "is-on" : "is-locked",
      active === n.id ? "is-active" : "",
      flashing.has(n.id) ? "is-flash" : "",
    ].join(" ");
    const inner = (
      <>
        <span className="lit__base">{n.label}</span>
        <span className="lit__glow" aria-hidden="true">
          {n.label}
        </span>
      </>
    );
    if (!on) {
      // zaključano: ostaje u DOM-u i fokusu, ali ne vodi nikamo
      return (
        <a role="link" aria-disabled="true" aria-describedby="nav-opis" tabIndex={0} className={cls}>
          {inner}
        </a>
      );
    }
    return (
      <a
        href={`${prefix}#${n.id}`}
        className={cls}
        aria-current={active === n.id ? "location" : undefined}
        onClick={variant === "menu" ? (e) => fromMenu(e, n.id) : undefined}
      >
        {inner}
      </a>
    );
  };

  return (
    <>
      <header className={`nav ${home ? "nav--home" : ""} ${scrolled ? "is-scrolled" : ""} ${entered ? "is-entered" : ""}`}>
        <div className="nav__inner">
          <a href={homeHref} className="nav__brand" aria-label="TRI EL INFLUENCE, početak stranice">
            <span className="nav__mark">
              <Monogram />
            </span>
            {/* ime linka daje aria-label linka (vrijedi i na mobitelu, gdje se natpis ne prikazuje) */}
            <span className="nav__word">
              <Wordmark />
            </span>
          </a>
          <nav aria-label="Glavna navigacija" className="nav__links">
            <ul>
              {NAV.map((n, i) => (
                <li key={n.id} className={n.always ? "is-always" : ""} style={{ "--i": i } as React.CSSProperties}>
                  {item(n, "nav")}
                </li>
              ))}
            </ul>
          </nav>
          <a href={`${prefix}#kontakt`} className="nav__contact">
            Kontakt
          </a>
          <button
            ref={menuBtnRef}
            type="button"
            className="nav__menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mobilni-izbornik"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="sr-only">{menuOpen ? "Zatvori izbornik" : "Otvori izbornik"}</span>
            <span className="nav__burger" aria-hidden="true" />
          </button>
        </div>
        <p id="nav-opis" className="sr-only">
          Stavka postaje dostupna kad do te sekcije dođete skrolanjem. Kontakt je uvijek dostupan.
        </p>
      </header>

      <div id="mobilni-izbornik" className={`menu ${menuOpen ? "is-open" : ""}`} hidden={!menuOpen}>
        <nav aria-label="Izbornik">
          <ul>
            {NAV.map((n) => (
              <li key={n.id}>{item(n, "menu")}</li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
