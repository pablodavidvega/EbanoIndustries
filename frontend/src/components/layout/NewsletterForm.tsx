"use client";

import { useState, type FormEvent } from "react";

// TODO (paso 7): enviar el correo a POST /api/newsletter.
export default function NewsletterForm() {
  const [sent, setSent] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(true);
  }

  if (sent) {
    return <p className="mt-8 animate-aparecer font-serif text-xl italic">Gracias, pronto recibirás nuestras novedades.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row sm:gap-0">
      <label htmlFor="newsletter-email" className="sr-only">
        Correo electrónico
      </label>
      <input
        id="newsletter-email"
        type="email"
        required
        placeholder="Tu correo electrónico"
        className="min-w-0 flex-1 border border-linea bg-white px-4 py-3.5 text-sm outline-none transition-colors placeholder:text-gris/70 focus:border-tinta"
      />
      <button type="submit" className="boton boton-oscuro">
        Suscribirme
      </button>
    </form>
  );
}
