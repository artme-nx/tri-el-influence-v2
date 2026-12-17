import images from "./images.json";

export type ImageName = keyof typeof images;
export const IMAGES = images as Record<ImageName, { w: number; h: number; widths: number[] }>;

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Putanja do statične datoteke iz /public, s basePathom u produkciji. */
export const asset = (path: string) => `${BASE}${path}`;

/** Hrvatski zapis brojeva: 1.118.495 */
export const formatHr = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export const srcSet = (name: ImageName, ext: "avif" | "webp") =>
  IMAGES[name].widths.map((w) => `${asset(`/img/${name}-${w}.${ext}`)} ${w}w`).join(", ");

export const largest = (name: ImageName, ext: "avif" | "webp" = "webp") => {
  const ws = IMAGES[name].widths;
  return asset(`/img/${name}-${ws[ws.length - 1]}.${ext}`);
};

export const fallback = (name: ImageName) => {
  const ws = IMAGES[name].widths;
  const w = ws.find((x) => x >= 1000) ?? ws[ws.length - 1];
  return asset(`/img/${name}-${w}.webp`);
};

/** Omjer širine i visine fotografije (iz manifesta). */
export const aspect = (name: ImageName) => IMAGES[name].w / IMAGES[name].h;
const vw = (n: number) => `${Math.round(n)}vw`;

/**
 * sizes za fotografiju preko cijelog ekrana (object-fit: cover): kad je ekran uži od fotografije, ona ga prekriva
 * po visini, pa je prikazana širina visina ekrana × omjer fotografije (na mobitelu ~3× šira od ekrana).
 * zoom: fotografija je dodatno uvećana (transform: scale), pa je prikazana širina toliko puta veća.
 */
export const coverScreenSizes = (name: ImageName, width = 100, zoom = 1) =>
  `(max-aspect-ratio: ${IMAGES[name].w}/${IMAGES[name].h}) ${Math.round(aspect(name) * 100 * zoom)}vh, ${vw(width * zoom)}`;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
