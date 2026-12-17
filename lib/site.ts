// Jedini izvor podataka za stranicu (prepisano iz ZADATAK.md — ništa izmišljeno).
import chart from "./chart-data.json";

export const COMPANY = {
  brand: "TRI EL INFLUENCE",
  legalName: "TRI EL INFLUENCE d.o.o. za usluge",
  shortLegalName: "TRI EL INFLUENCE d.o.o.",
  street: "Ulica Božidara Špišića 17",
  postalCode: "44000",
  city: "Sisak",
  country: "Hrvatska",
  oib: "01445223037",
  phoneDisplay: "099 545 3255",
  phoneHref: "tel:+385995453255",
  phoneIntl: "+385995453255",
  email: "helena.ancic.business@gmail.com",
} as const;

// TODO[klijent]: konačna domena (zasad GitHub Pages adresa); postaviti NEXT_PUBLIC_SITE_URL
// (verzija 2 je na zasebnoj adresi, uz v1 na /tri-el-influence)
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://artme-nx.github.io/tri-el-influence-v2").replace(/\/$/, "");

/**
 * Navigacija. Stavka se „upali“ (postane klikabilna) kad posjetitelj prvi put dođe do sekcije.
 * Kontakt je klikabilan od prve sekunde (put do kontakta je uvijek jedan klik).
 */
export const NAV = [
  { id: "klijenti", label: "Klijenti", always: false },
  { id: "rezultati", label: "Rezultati", always: false },
  { id: "galerija", label: "Galerija", always: false },
  { id: "o-nama", label: "O nama", always: false },
  { id: "kontakt", label: "Kontakt", always: true },
] as const;
export type NavId = (typeof NAV)[number]["id"];

/** Tekst heroja: ulazi na kraju uvoda (naslov, podnaslov, pa dvije brojke). */
export const HERO = {
  title: "Sadržaj koji zaustavlja skrolanje.",
  /**
   * Isti naslov u dva retka (ulaze redak po redak), na desktopu i na mobitelu. Drugi redak je dulji; naslov se
   * smanji toliko da on stane u stupac (--hero-title-measure u tokenima), pa nijedna riječ ne ostane sama.
   */
  titleLines: ["Sadržaj koji", "zaustavlja skrolanje."],
  lead: "Organski, putem influencera. Sadržaj koji ljudi gledaju, komentiraju i pamte.",
  /**
   * Dva broja iste veličine (desktop: jedan ispod drugog, mobitel: jedan uz drugi).
   * PRIJEDLOG: brojke se još dorađuju s klijentom. NE pisati „koji nam vjeruju“.
   */
  stats: [
    { id: "mreza", number: "700+", text: "influencera u\u00a0našoj mreži, diljem Hrvatske", proposal: false },
    // PRIJEDLOG (čeka potvrdu klijenta): zbroj triju profila iz RESULTS.big (1.118.495 + 2.768.121 + 6.601.909
    // = 10.488.525). Oblik „10,4 mil.“ zadao je korisnik; zaokruženo bi bilo „10,5 mil.“ — potvrditi.
    { id: "prikazi", number: "10,4\u00a0mil.", text: "prikaza na tri profila, svaki u\u00a030\u00a0dana", proposal: true },
  ],
} as const;

/** Redak izvora uz svaki rezultat (tekst zadao korisnik 15. 12. 2026.). */
export const RESULT_SOURCE = "Izvor: Instagram analitika, 30 dana";

/**
 * Rezultati — brojke točno kako ih je klijent zadao. Snimke analitike ostaju u materijali/ i na stranici se
 * ne prikazuju; krivulje u lib/chart-data.json prenesene su s njih (scripts/trace-charts.mjs).
 */
export const RESULTS = {
  phoenix: {
    id: "phoenix",
    name: "Hotel Phoenix",
    before: 42282,
    after: 361997,
    multiplier: "8,6×",
    unit: "pregleda",
    series: chart.phoenix,
    // vrh skale i oznake osi, očitano sa snimki (vidi ODLUKE.md)
    axisMax: 32000,
    axisLabels: ["32 tis.", "16 tis.", "0"],
  },
  terme: {
    id: "terme",
    name: "Terme Jezerčica",
    before: 23943,
    after: 86642,
    multiplier: "3,6×",
    unit: "prikaza",
    series: chart.terme,
    axisMax: undefined,
    axisLabels: undefined,
  },
  /** Tri velike brojke, redom od najmanje prema najvećoj (rast do vrhunca). */
  big: [
    { id: "ivica", name: "Ivan Martić Ivica", value: 1118495, label: "prikaza u 30 dana" },
    // „prikaz“ (jednina) — gramatički uz broj koji završava na 1, kao u ZADATAK.md
    { id: "helena", name: "Helena Ančić", value: 2768121, label: "prikaz u 30 dana" },
    { id: "udruga", name: "Udruga Roditelji za djecu", value: 6601909, label: "prikaza u 30 dana" },
  ],
} as const;

export type BigResult = (typeof RESULTS.big)[number];
export const bigResult = (id: BigResult["id"]) => RESULTS.big.find((b) => b.id === id)!;

/**
 * Ekrani velikih brojki u sekciji Rezultati, redom (17. 12.): Udruga Roditelji za djecu na fotografiji Helene pred
 * publikom (PHOTOS.stage), zatim Helena Ančić. Ivan Martić Ivica ovdje NIJE: njegova brojka (1.118.495) ostaje u
 * kadru 1 galerije, a u heroju je dio zbroja „10,4 mil.“. `step`: jačina sjaja iza brojke (.big--1 … --3).
 */
export const BIG_SCREENS = [
  { id: "udruga", step: 1, photo: true },
  { id: "helena", step: 2, photo: false },
] as const satisfies readonly { id: BigResult["id"]; step: 1 | 2 | 3; photo: boolean }[];

/**
 * Klijenti i suradnje — redoslijed iz zadatka, ali Hotel Phoenix ZADNJI (17. 12.): popis stane na njemu, a njegovo
 * ime ostane na ekranu i postane naslov prvog rezultata (components/phoenix-handoff.tsx). Zato mora biti zadnji.
 * `result`: klijent ima rezultat na stranici (rezultati su u sljedećoj sekciji, uz popis se ne prikazuju).
 * `short`: kraći oblik za tanku traku.
 */
// TODO[klijent]: trebaju li „Udruga Roditelji za djecu“ i „Helena Ančić“ (imaju rezultate) biti i na ovom popisu?
export const CLIENTS = [
  { name: "Terme Jezerčica", result: true },
  { name: "Ivan Martić Ivica", result: true },
  { name: "Stanislav Krofak", result: false },
  { name: "Kampanja za gradonačelnika Grada Zagreba", result: false },
  { name: "Alfa Digital", result: false },
  { name: "Emisija Sport nedjeljom", short: "Sport nedjeljom", result: false },
  { name: "Hotel Phoenix", result: true },
] as const satisfies readonly { name: string; short?: string; result: boolean }[];

/** Zadnji klijent na popisu (Hotel Phoenix): njegovo ime prelazi u naslov rezultata. */
export const HANDOFF_CLIENT = CLIENTS[CLIENTS.length - 1].name;

export const clientShort = (c: (typeof CLIENTS)[number]) => ("short" in c ? c.short : c.name);


/**
 * Fotografije klijentice (16. 12., izvornici u materijali/nove/). `focus` je točka fokusa (lice ili figura) u postocima
 * fotografije i koristi se kao object-position: ta točka ostaje na istom relativnom mjestu u svakom kadru, pa ga
 * kadriranje (i na mobitelu) ne odreže. Opisi su neutralni dok klijent ne potvrdi tko je na fotografijama.
 */
export const PHOTOS = {
  /** HERO: mutna zebra oko okvira (prvi kadar hoda, poravnat s okvirom) i zadnji kadar hoda u okviru. S pokretom
   *  hod crta canvas (lib/intro-player.ts); zadnji kadar kao slika je za smanjeno kretanje i bez JS-a. */
  hero: { backdrop: "intro-pozadina", still: "intro-kraj" },
  /** pozadina prve od tri brojke: govornica na pozornici leđima, ispred publike (figura 36 % 40 %) */
  stage: { img: "pozornica-publika", focus: "36% 40%" },
  /** KONTAKT, diskretno uz sjaj (17. 12.): smijeh, ruke na prugastoj kutiji (web-02, gornji dio fotografije do dna
   *  kutije; pozadina potamnjena, scripts/optimize-images.mjs). Lice je na 52 % 44 %, kutija na 50 % 82 %. focus (mobitel, okvir puni širinu i 33rem visine): sredina, dno kadra uz dno kutije. focusLg (desktop,
   *  stupac koji izblijedi udesno): fotografija pomaknuta ulijevo, pa lice i kutija ostanu u neprozirnom dijelu. */
  contact: { img: "kontakt-kutija", focus: "50% 95%", focusLg: "100% 95%" },
} as const;

/**
 * HERO, uvod: feed u okviru 9 : 16, redom odozgo (kao listanje reelsa). Izrezi na lica su u scripts/optimize-images.mjs
 * (feed-*). Zadnja slika feeda je zebra: to je prvi kadar klipa hoda, pa je crta canvas, a ne ova lista.
 */
export const FEED = [
  "feed-nastup-dvorana",
  "feed-panel-mikrofon",
  "feed-panel-grupa",
  "feed-tim-backdrop",
  "feed-konferencija",
  "feed-pozornica-publika",
  "feed-izjava-mikrofoni",
  "feed-ulica-setnja",
] as const;

/**
 * GALERIJA — niz od tri kadra (3D vrpca je u git povijesti; kadar 4 „Helena“ maknut 17. 12.). focus = točka u udjelima fotografije (kadra iz
 * scripts/optimize-images.mjs) koju kadar drži na mjestu: oči, lica ili figura.
 * TODO[klijent]: tko je na fotografijama — opisi namjerno bez imena.
 */
export const GALERIJA = {
  /**
   * Kadar 1 · U MORU SADRŽAJA: gotov plakat klijentice, cijeli (contain), uz rečenicu i brojku Ivice. Rečenica od 17. 12.
   * (prije „U moru sadržaja ljudi sami biraju što će gledati.“); prijelomi su zadani, bez jedne riječi same u retku.
   */
  pogled: {
    img: "poster-mikrofon-prozor",
    alt: "Plakat: govornica s mikrofonom u uskom prozoru u boji, okolo ista dvorana s foteljama u crno-bijelom",
    lines: ["U moru sadržaja", "bitno je istaknuti se", "izvan okvira."],
  },
  /** Kadar 2 · DOGAĐAJI: stog kartica 16 : 10 (kadrovi izrezani u buildu, lica u gornjoj trećini). */
  dogadaji: {
    cards: [
      { img: "nastup-dvorana", alt: "Govornica u kockastoj haljini prolazi dvoranom kraj publike" },
      { img: "panel-fotelja", alt: "Govornica u fotelji s mikrofonom tijekom panel-razgovora" },
      { img: "panel-grupa", alt: "Grupna fotografija pet osoba na događanju, ispred platna" },
      { img: "tim-backdrop", alt: "Grupna fotografija pet osoba ispred panoa na događanju" },
      { img: "konferencija", alt: "Dvoje govornika za stolom na konferenciji za medije" },
      { img: "ulica-zebra", alt: "Prelazak pješačkog prijelaza u gradu" },
    ],
    tags: ["kampanje", "događaji", "ljudi"],
    side: ["više", "od", "pogleda"],
    place: ["Sisak", "Hrvatska"],
  },
  /** Kadar 3 · PAŽNJA: plakat s izrezanom osobom (Vision): izjava pred mikrofonima. Varijanta B (šetnja) i njezin
   *  prekidač maknuti su 17. 12.; izvornici ostaju u materijali/. */
  poster: {
    word: "PAŽNJA",
    front: 2, // koliko donjih slova („PA“) stoji i ispred osobe
    figure: { img: "poster-izjava-mikrofoni", alt: "Izjava za medije pred mikrofonima na stalku" },
    lead: ["Pažnja se ne kupuje.", "Zarađuje se sadržajem", "koji ljudi gledaju do kraja."],
    side: "Organski. Influenceri. Rezultat.",
    slogan: "Sadržaj koji zaustavlja skrolanje.",
    close: ["Više od objave.", "Sadržaj koji se gleda.", "I pamti."],
  },
} as const;


/**
 * O nama — tri tvrdnje (tekst zadao korisnik 15. 12. 2026., preformulirano iz teksta klijenta u ZADATAK.md).
 * Ton: mirno i činjenično, bez usporedbi s drugima, negacija, superlativa i obećanja.
 */
export const ABOUT = {
  claims: [
    {
      title: "Društvene mreže su sve što radimo.",
      text: "Digitalni marketing, od prvog dana samo na mrežama.",
    },
    {
      title: "Kampanje vodimo kroz ljude.",
      text: "Više od 700 influencera u\u00a0Hrvatskoj, organski.",
    },
    {
      title: "Svaka suradnja kreće od klijenta.",
      text: "Gradimo profil, osmišljavamo sadržaj i vodimo kampanju prema onome što tom klijentu treba.",
    },
  ],
} as const;
