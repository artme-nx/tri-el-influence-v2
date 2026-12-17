"use client";

import { useEffect, useRef, useState } from "react";
import { applyPalette, syncPaletteChrome, type Palette } from "@/lib/palette";

/**
 * Prekidač paleta (A, B, C, D iz lib/palettes.json), i u produkciji: klijentica na objavljenoj stranici bira paletu.
 * Radi i adresa ?paleta=a|b|c|d (skripta prije prvog iscrtavanja u app/layout.tsx); bez parametra vrijedi zadana A.
 * Paleta se mijenja odmah, bez ponovnog učitavanja i bez uvoda, a adresa prati izbor.
 * Desktop (od 64rem): stupac gumba na sredini desnog ruba, u rubnom razmaku, s natpisom „paleta“.
 * Mobitel: samo uska kartica „paleta“ u desnom rubnom razmaku (ne prekriva sadržaj); dodir otvori gumbe,
 * izbor, dodir izvan njih ili Esc ih zatvori.
 */
export function PaletteSwitch({ palettes }: { palettes: readonly Palette[] }) {
  const [current, setCurrent] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setCurrent(document.documentElement.getAttribute("data-paleta") ?? palettes[0]?.id ?? null);
    syncPaletteChrome();
  }, [palettes]);

  // otvoreno (samo mobitel): dodir izvan prekidača ili Esc zatvori
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label = current ? `paleta ${current.toUpperCase()}` : "paleta";

  return (
    <div ref={rootRef} className="palette-switch" data-open={open || undefined}>
      <button
        ref={toggleRef}
        type="button"
        className="palette-switch__toggle"
        aria-expanded={open}
        aria-controls="paleta-izbor"
        aria-label={`Paleta boja (sada ${current?.toUpperCase() ?? "A"})`}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">{label}</span>
      </button>
      <div id="paleta-izbor" className="palette-switch__list" role="group" aria-label="Paleta boja">
        <span className="palette-switch__label" aria-hidden="true">
          paleta
        </span>
        {palettes.map((p) => (
          <button
            key={p.id}
            type="button"
            className="palette-switch__btn"
            aria-pressed={current === p.id}
            title={`Paleta ${p.id.toUpperCase()}: ${p.name}`}
            onClick={() => {
              applyPalette(p.id);
              setCurrent(p.id);
              setOpen(false);
            }}
          >
            {p.id.toUpperCase()}
          </button>
        ))}
      </div>
    </div>
  );
}
