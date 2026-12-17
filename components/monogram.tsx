import { MONO } from "@/lib/logo-shape";

/**
 * Monogram iz pravog loga (navigacija, footer): ispunjeni oblik iz lib/logo-shape.ts, iste datoteke kao natpis i
 * uvod heroja. Okvir je isti kao prije (888 × 842), pa se raspored ne mijenja.
 */
export function Monogram({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="-4 -5 888 842"
      className={className}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      <path d={MONO.t + MONO.e + MONO.i} />
    </svg>
  );
}

/**
 * Samo za favicon (app/icon.svg iz scripts/generate-icon.mjs i favicon palete u lib/palette.ts): monogram kao četiri
 * poteza, koje favicon crta deblje od loga (48 umjesto 32), da se na 16–32 px ne izgubi.
 */
export const MONOGRAM_PATHS = ["M0 15H294V833", "M799 15H381V818H818", "M398 408H796", "M861 0V833"];
