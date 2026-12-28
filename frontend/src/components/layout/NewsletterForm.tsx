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
    return (
      <p className="animate-aparecer rounded-full bg-white/10 px-6 py-3 text-sm font-medium text-white ring-1 ring-white/20">
        ¡Gracias! Pronto recibirás nuestras ofertas.
      </p>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-md gap-2 rounded-full bg-white p-1.5 shadow-lujo transition-shadow duration-500 focus-within:shadow-lujo-hover"
    >
      <label htmlFor="newsletter-email" className="sr-only">
        Correo electrónico
      </label>
      <input
        id="newsletter-email"
        type="email"
        required
        placeholder="Tu correo electrónico"
        className="min-w-0 flex-1 bg-transparent pl-4 text-sm text-ebano outline-none placeholder:text-nogal/50"
      />
      <button type="submit" className="boton boton-primario px-6 py-2.5 text-sm">
        Suscribirme
      </button>
    </form>
  );
}
