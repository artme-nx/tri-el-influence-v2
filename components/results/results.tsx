import { BIG_SCREENS, PHOTOS, RESULTS, bigResult } from "@/lib/site";
import { ResultScene } from "./result-scene";
import { BigNumber } from "./big-number";

/** REZULTATI (Hotel Phoenix, zatim Terme Jezerčica) i VELIKE BROJKE (Udruga, Helena). Sve brojke iz lib/site.ts. */
export function Results() {
  const { phoenix, terme } = RESULTS;
  return (
    <section id="rezultati" className="results" aria-labelledby="rezultati-naslov">
      {/* naslov Phoenixa je ime koje stiže iz popisa klijenata (Phoenix je zadnji na popisu) */}
      <ResultScene data={phoenix} size="lg" handoff>
        <h2 id="rezultati-naslov" className="section-title rs__section">
          Rezultati
        </h2>
      </ResultScene>
      <ResultScene data={terme} size="sm" />

      {/* VELIKE BROJKE: svaka na svom ekranu (redoslijed i sjaj u BIG_SCREENS). Prijelaz: prva brojka (Udruga) stoji
          na jako zatamnjenoj fotografiji Helene pred publikom (pozornica). */}
      <div className="bigs">
        {BIG_SCREENS.map(({ id, step, photo }) => {
          const b = bigResult(id);
          return (
            <BigNumber
              key={id}
              id={id}
              name={b.name}
              value={b.value}
              label={b.label}
              step={step}
              photo={photo ? PHOTOS.stage : undefined}
            />
          );
        })}
      </div>
    </section>
  );
}
