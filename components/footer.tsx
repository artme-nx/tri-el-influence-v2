import { COMPANY } from "@/lib/site";
import { asset } from "@/lib/utils";
import { Monogram } from "./monogram";
import { Wordmark } from "./wordmark";

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__grid">
        <div className="footer__brand">
          <Monogram className="footer__mark" />
          <p className="footer__word">
            <Wordmark />
          </p>
        </div>

        <address className="footer__company">
          <p className="footer__legal">{COMPANY.legalName}</p>
          <p>
            {COMPANY.street}, {COMPANY.postalCode} {COMPANY.city}
          </p>
          <p>OIB: {COMPANY.oib}</p>
          <p>
            <a href={COMPANY.phoneHref}>{COMPANY.phoneDisplay}</a>
          </p>
          <p>
            <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
          </p>
        </address>

        <div className="footer__legalnotes">
          <p>
            <a href={asset("/privatnost/")}>Pravila privatnosti</a>
          </p>
          {/* TODO[klijent]: linkovi na društvene mreže (Instagram, TikTok, Facebook…) nisu dostavljeni — namjerno izostavljeni */}
          <p id="kolacici" className="footer__cookies">
            Kolačići: stranica ne koristi kolačiće za praćenje ni oglašavanje, pa ne traži privolu.{" "}
            <a href={asset("/privatnost/#kolacici")}>Više o tome</a>
          </p>
          {/* TODO[klijent]: ako se doda analitika (npr. Google Analytics) ili Meta Pixel, treba banner za privolu */}
        </div>
      </div>
      <div className="wrap footer__bottom">
        <p>
          © {new Date().getFullYear()} {COMPANY.shortLegalName}
        </p>
      </div>
    </footer>
  );
}
