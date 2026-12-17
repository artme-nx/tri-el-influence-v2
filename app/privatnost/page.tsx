import type { Metadata } from "next";
import { SiteNav } from "@/components/site-nav";
import { Footer } from "@/components/footer";
import { COMPANY, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pravila privatnosti",
  description: "Kako TRI EL INFLUENCE d.o.o. obrađuje podatke poslane putem kontakt forme i koristi li kolačiće.",
  alternates: { canonical: SITE_URL + "/privatnost/" },
  robots: { index: true, follow: true },
};

// TODO[klijent]: tekst dati na pregled pravniku / službeniku za zaštitu podataka prije objave
export default function Privacy() {
  return (
    <>
      <SiteNav home={false} />
      <main id="sadrzaj" className="legal">
        <div className="wrap legal__wrap">
          <h1 className="legal__title">Pravila privatnosti</h1>
          {/* TODO[klijent]: potvrditi datum stupanja na snagu */}
          <p className="legal__meta">Vrijede od dana objave stranice.</p>

          <h2>Voditelj obrade</h2>
          <p>
            {COMPANY.legalName}, {COMPANY.street}, {COMPANY.postalCode} {COMPANY.city}, OIB {COMPANY.oib}.
            <br />
            E-mail: <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>, telefon:{" "}
            <a href={COMPANY.phoneHref}>{COMPANY.phoneDisplay}</a>.
          </p>

          <h2>Koje podatke prikupljamo</h2>
          <p>
            Samo podatke koje sami upišete u kontakt formu: ime, e-mail adresu i sadržaj poruke. Ne tražimo nikakve
            druge osobne podatke.
          </p>

          <h2>Zašto i na kojoj osnovi</h2>
          <p>
            Podatke koristimo samo kako bismo odgovorili na vaš upit i, ako to želite, dogovorili suradnju.
            Pravna osnova je poduzimanje radnji na vaš zahtjev prije sklapanja ugovora i naš legitimni interes da
            odgovorimo na upit (članak 6. stavak 1. točke (b) i (f) Opće uredbe o zaštiti podataka, GDPR).
          </p>

          <h2>Tko još vidi podatke</h2>
          <p>
            Poruka iz forme do našeg e-maila putuje preko servisa Web3Forms, koji je prosljeđuje e-poštom i služi kao
            izvršitelj obrade. Podatke ne prodajemo i ne ustupamo trećima za oglašavanje.
          </p>
          {/* TODO[klijent]: ako se forma prebaci na Formspree ili drugi servis, ovdje promijeniti naziv */}

          <h2>Koliko dugo ih čuvamo</h2>
          <p>
            Onoliko koliko je potrebno da odgovorimo na upit i vodimo eventualnu suradnju, a zatim ih brišemo, osim
            ako nas zakon obvezuje da ih čuvamo dulje.
          </p>
          {/* TODO[klijent]: upisati konkretan rok čuvanja ako postoji interna odluka */}

          <h2>Vaša prava</h2>
          <p>
            Možete zatražiti pristup svojim podacima, ispravak, brisanje, ograničenje obrade i prenosivost te uložiti
            prigovor na obradu. Dovoljno je pisati na <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>. Ako
            smatrate da su vam prava povrijeđena, možete podnijeti pritužbu Agenciji za zaštitu osobnih podataka
            (AZOP).
          </p>

          <h2 id="kolacici">Kolačići</h2>
          <p>
            Stranica ne koristi kolačiće za praćenje, analitiku ni oglašavanje, pa ne traži vašu privolu. Fontovi i
            slike učitavaju se s iste adrese kao i stranica, bez vanjskih servisa za praćenje.
          </p>
          <p>
            Pružatelj hostinga može, kao i svaki web poslužitelj, kratkotrajno bilježiti tehničke podatke o pristupu
            (npr. IP adresu) radi sigurnosti i rada stranice.
          </p>
          {/* TODO[klijent]: kad bude poznat konačni hosting/domena, imenovati pružatelja hostinga */}
        </div>
      </main>
      <Footer />
    </>
  );
}
