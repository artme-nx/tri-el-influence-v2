import { COMPANY, PHOTOS } from "@/lib/site";
import { Picture } from "./picture";
import { ContactForm } from "./contact-form";

/**
 * KONTAKT — crna sa sjajem odozdo (bez ravne plohe). Golemi „JAVITE SE“ preko cijele širine,
 * ispod telefon (click-to-call) i e-mail, zatim forma. Adresa je u footeru. Diskretna fotografija (smijeh, ruke na
 * prugastoj kutiji; izrez i obrada u lib/site.ts) stoji iznad sjaja, zatamnjena i s rubovima koji izblijede: desktop lijevo ispod kontakata, mobitel iza poziva;
 * forma uvijek ostaje na čistom sjaju. Sjaj je ispod fotografije, pa ne mijenja boju kože.
 */
export function Contact() {
  return (
    <section
      id="kontakt"
      className="contact"
      aria-labelledby="kontakt-naslov"
      data-hold="kontakt: zastoj, pa slobodno"
      data-snap-nav="kontakt"
    >
      {/* pozornica: kad sekcija sjedne, stoji --pause skrola, pa se sadržaj slobodno skrola (globals.css, lib/snap.ts) */}
      <div className="contact__stage" data-hold-stage>
        <div
          className="contact__photo"
          style={{ "--focus": PHOTOS.contact.focus, "--focus-lg": PHOTOS.contact.focusLg } as React.CSSProperties}
          aria-hidden="true"
        >
          <Picture
            name={PHOTOS.contact.img}
            alt=""
            /* okvir je viši od omjera fotografije, pa je ona šira od okvira (cover): mobitel ~36rem, desktop do ~52rem */
            sizes="(min-width: 64rem) max(46vw, 52rem), max(100vw, 36rem)"
            className="contact__picture"
            imgClassName="contact__img"
          />
          <div className="grain" />
        </div>
        <div className="wrap contact__wrap">
          <h2 id="kontakt-naslov" className="section-title contact__label">
            Kontakt
          </h2>
          <p className="contact__call">Javite se</p>
          <div className="contact__grid">
            <ul className="contact__lines">
              <li>
                <span className="contact__key">Telefon</span>
                <a
                  href={COMPANY.phoneHref}
                  className="contact__line contact__phone"
                >
                  {COMPANY.phoneDisplay}
                </a>
              </li>
              <li>
                <span className="contact__key">E-mail</span>
                <a
                  href={`mailto:${COMPANY.email}`}
                  className="contact__line contact__mail"
                >
                  {COMPANY.email}
                </a>
              </li>
            </ul>
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
