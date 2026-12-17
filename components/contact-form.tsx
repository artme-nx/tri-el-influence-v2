"use client";

import { useState } from "react";
import { COMPANY } from "@/lib/site";
import { asset } from "@/lib/utils";

/**
 * Kontakt forma → Web3Forms → helena.ancic.business@gmail.com
 * Ključ: NEXT_PUBLIC_WEB3FORMS_KEY u .env.local (vidi .env.example i ODLUKE.md).
 * Ključ je javni po dizajnu servisa (vezan uz e-mail primatelja), pa smije biti u klijentskom kodu.
 */
const ACCESS_KEY = process.env.NEXT_PUBLIC_WEB3FORMS_KEY ?? "";

type Status = "idle" | "sending" | "sent" | "error" | "nokey";
type Errors = Partial<Record<"name" | "email" | "message", string>>;

function validate(data: FormData): Errors {
  const e: Errors = {};
  const name = String(data.get("name") ?? "").trim();
  const email = String(data.get("email") ?? "").trim();
  const message = String(data.get("message") ?? "").trim();
  if (!name) e.name = "Upišite ime.";
  if (!email) e.email = "Upišite e-mail adresu.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "E-mail adresa nije potpuna, npr. ime@domena.hr.";
  if (!message) e.message = "Napišite poruku.";
  return e;
}

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Errors>({});

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const data = new FormData(form);
    const errs = validate(data);
    setErrors(errs);
    if (Object.keys(errs).length) {
      form.querySelector<HTMLElement>(`[name="${Object.keys(errs)[0]}"]`)?.focus();
      return;
    }
    if (data.get("botcheck")) return; // zamka za botove
    if (!ACCESS_KEY) {
      setStatus("nokey");
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: ACCESS_KEY,
          subject: "Novi upit s web stranice TRI EL INFLUENCE",
          from_name: "Web stranica TRI EL INFLUENCE",
          name: data.get("name"),
          email: data.get("email"),
          replyto: data.get("email"),
          message: data.get("message"),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success !== false) {
        setStatus("sent");
        form.reset();
      } else setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div className="form__done" role="status">
        <p className="form__done-title">Poruka je poslana</p>
        <p>Javit ćemo vam se na e-mail koji ste upisali.</p>
        <button type="button" className="link-quiet" onClick={() => setStatus("idle")}>
          Pošaljite novu poruku
        </button>
      </div>
    );
  }

  const field = (name: keyof Errors) => ({
    name,
    id: `f-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `f-${name}-err` : undefined,
    onChange: () => errors[name] && setErrors((e) => ({ ...e, [name]: undefined })),
  });

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <div className="form__row">
        <label htmlFor="f-name" className="form__label">
          Ime
        </label>
        <input {...field("name")} type="text" autoComplete="name" className="form__input" />
        {errors.name && (
          <p id="f-name-err" className="form__error">
            {errors.name}
          </p>
        )}
      </div>
      <div className="form__row">
        <label htmlFor="f-email" className="form__label">
          E-mail
        </label>
        <input {...field("email")} type="email" autoComplete="email" inputMode="email" className="form__input" />
        {errors.email && (
          <p id="f-email-err" className="form__error">
            {errors.email}
          </p>
        )}
      </div>
      <div className="form__row">
        <label htmlFor="f-message" className="form__label">
          Poruka
        </label>
        <textarea {...field("message")} rows={5} className="form__input form__textarea" />
        {errors.message && (
          <p id="f-message-err" className="form__error">
            {errors.message}
          </p>
        )}
      </div>
      <input type="checkbox" name="botcheck" className="form__trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />

      <div className="form__foot">
        <button type="submit" className="btn" disabled={status === "sending"}>
          {status === "sending" ? "Šaljem poruku…" : "Pošaljite poruku"}
        </button>
        <p className="form__privacy">
          Podatke iz forme koristimo samo za odgovor na upit.{" "}
          <a href={asset("/privatnost/")} className="link-quiet">
            Pravila privatnosti
          </a>
        </p>
      </div>

      <div aria-live="polite" className="form__status">
        {status === "error" && (
          <p className="form__error">
            Poruka nije poslana zbog greške u vezi. Pokušajte ponovno ili pišite izravno na{" "}
            <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>.
          </p>
        )}
        {status === "nokey" && (
          <p className="form__error">
            Forma još nije povezana s e-mailom. Dok ne bude, pišite izravno na{" "}
            <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> ili nazovite{" "}
            <a href={COMPANY.phoneHref}>{COMPANY.phoneDisplay}</a>.
          </p>
        )}
      </div>
    </form>
  );
}
