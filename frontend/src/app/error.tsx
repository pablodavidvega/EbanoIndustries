"use client";

import Link from "next/link";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section className="mx-auto max-w-xl px-5 py-32 text-center">
      <p className="text-[13px] uppercase tracking-[0.3em] text-acento">Algo salió mal</p>
      <h1 className="mt-4 font-serif text-5xl">No pudimos cargar esta página</h1>
      <p className="mt-4 text-gris">Intenta de nuevo en unos segundos. Si el problema continúa, escríbenos por WhatsApp.</p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="boton boton-oscuro">Reintentar</button>
        <Link href="/" className="boton boton-linea">Ir al inicio</Link>
      </div>
    </section>
  );
}
