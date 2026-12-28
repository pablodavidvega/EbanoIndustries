import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-5 py-32 text-center">
      <p className="text-[13px] uppercase tracking-[0.3em] text-acento">Error 404</p>
      <h1 className="mt-4 font-serif text-5xl">No encontramos esta página</h1>
      <p className="mt-4 text-gris">Es posible que el producto ya no esté disponible o que el enlace haya cambiado.</p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/" className="boton boton-oscuro">Ir al inicio</Link>
        <Link href="/ofertas" className="boton boton-linea">Ver ofertas</Link>
      </div>
    </section>
  );
}
