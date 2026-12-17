import { Pogled } from "./galerija/pogled";
import { Dogadaji } from "./galerija/dogadaji";
import { Poster } from "./galerija/poster";

/**
 * GALERIJA — niz od tri kadra (3D vrpca iz prvog prolaza i kadar 4 „Helena“ ostaju u git povijesti):
 *   1 U MORU SADRŽAJA (gotov plakat, cijeli) → 2 DOGAĐAJI (stog kartica) → 3 PAŽNJA (plakat s izrezom).
 * Svaki kadar vodi svoju animaciju; boje su samo iz tokena (--pogled-*, --dogadaji-*, --poster-*).
 */
export function Gallery() {
  return (
    <section id="galerija" className="galerija" aria-labelledby="galerija-naslov">
      <Pogled />
      <Dogadaji />
      <Poster />
    </section>
  );
}
