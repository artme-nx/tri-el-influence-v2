// Pomoćne funkcije za SVG krivulje (svi grafovi na stranici).
export const CHART_W = 1000;
export const CHART_H = 400;

const xy = (series: readonly number[], max: number, w: number, h: number, padTop: number) =>
  series.map((v, i) => [(i / (series.length - 1)) * w, h - (v / max) * (h - padTop)] as const);

/** Izlomljena linija kao na Instagram grafu (ravni segmenti između dana). */
export function linePath(series: readonly number[], max: number, w = CHART_W, h = CHART_H, padTop = 4) {
  return xy(series, max, w, h, padTop)
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join("");
}

/** Ispuna ispod linije do osi x. */
export function areaPath(series: readonly number[], max: number, w = CHART_W, h = CHART_H, padTop = 4) {
  return `${linePath(series, max, w, h, padTop)}L${w} ${h}L0 ${h}Z`;
}
