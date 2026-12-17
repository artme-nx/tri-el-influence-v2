import type { Metadata, Viewport } from "next";
import { SmoothScroll } from "@/components/smooth-scroll";
import { PaletteSwitch } from "@/components/palette-switch";
import { COMPANY, SITE_URL } from "@/lib/site";
import { paletteBootScript, type Palette } from "@/lib/palette";
import palettes from "@/lib/palettes.json";
import { fontVariables } from "./fonts";
import "./globals.css";

// Vidljive palete i njihove boje generiraju se iz tokena (npm run tokens → lib/palettes.json); u kodu nema boja
const PALETTES: Palette[] = palettes.list.map(({ id, name }) => ({ id, name }));
const DEFAULT_PALETTE = palettes.list.find((p) => p.id === palettes.default) ?? palettes.list[0];

const TITLE = "TRI EL INFLUENCE | Influencer marketing na društvenim mrežama";
const DESCRIPTION =
  "Digitalni marketing na društvenim mrežama. Organske kampanje kroz više od 700 influencera u Hrvatskoj: gradimo profile, osmišljavamo sadržaj i vodimo kampanje.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL + "/"),
  title: { default: TITLE, template: "%s | TRI EL INFLUENCE" },
  description: DESCRIPTION,
  alternates: { canonical: SITE_URL + "/" },
  openGraph: {
    type: "website",
    locale: "hr_HR",
    url: SITE_URL + "/",
    siteName: "TRI EL INFLUENCE",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: SITE_URL + "/og.jpg", width: 1200, height: 630, alt: "TRI EL INFLUENCE, 700+ influencera u Hrvatskoj" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [SITE_URL + "/og.jpg"] },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  // podloga osnovne palete iz tokena; uz drugu paletu boju preglednika usklađuje PaletteSwitch
  themeColor: DEFAULT_PALETTE.background,
  colorScheme: "dark",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: COMPANY.brand,
  legalName: COMPANY.legalName,
  url: SITE_URL + "/",
  logo: SITE_URL + "/icon.svg",
  image: SITE_URL + "/og.jpg",
  description: DESCRIPTION,
  email: COMPANY.email,
  telephone: COMPANY.phoneIntl,
  taxID: COMPANY.oib,
  address: {
    "@type": "PostalAddress",
    streetAddress: COMPANY.street,
    postalCode: COMPANY.postalCode,
    addressLocality: COMPANY.city,
    addressCountry: "HR",
  },
};

// Prije prvog iscrtavanja: označi da JS radi (sakriva elemente uvodne animacije bez treptaja)
// i postavi paletu iz adrese (?paleta=a|b|c|d) ili iz sessionStorage; bez toga vrijedi zadana paleta A (:root u tokenima).
const NO_FLASH = `document.documentElement.classList.add('js');${paletteBootScript(PALETTES.map((p) => p.id))};`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="hr" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </head>
      <body>
        <a href="#sadrzaj" className="skip-link">
          Preskoči na sadržaj
        </a>
        <SmoothScroll />
        {children}
        {/* prekidač paleta i u produkciji: klijentica bira paletu na objavljenoj stranici */}
        <PaletteSwitch palettes={PALETTES} />
      </body>
    </html>
  );
}
