"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { enviar } from "@/lib/enviar";
import { formatFecha } from "@/lib/format";
import { ESTADOS_PEDIDO, type Rastreo } from "@/lib/pedido";
import Seguimiento from "@/components/pedido/Seguimiento";
import Campo, { Aviso } from "@/components/ui/Campo";

/** Consulta un pedido con su código y el correo de la compra, sin iniciar sesión. */
export default function RastreoForm() {
  const [enviando, setEnviando] = useState(false);
  const [pedido, setPedido] = useState<Rastreo>();
  const [mensaje, setMensaje] = useState<string>();
  const [errores, setErrores] = useState<Record<string, string>>({});
  const resultado = useRef<HTMLDivElement>(null);

  // En celular el resultado queda debajo del formulario: se lleva la vista hasta él
  useEffect(() => {
    if (pedido) resultado.current?.focus();
  }, [pedido]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const datos = Object.fromEntries(new FormData(event.currentTarget));
    setEnviando(true);
    setMensaje(undefined);
    const res = await enviar<Rastreo>("POST", "/api/rastreo", datos);
    setEnviando(false);
    setPedido(res.ok ? res.datos : undefined);
    setErrores(res.ok ? {} : res.errores);
    if (!res.ok) setMensaje(res.mensaje);
  }

  return (
    <>
      {/* method="post": si el JavaScript aún no carga, el correo no termina en la URL */}
      <form method="post" onSubmit={handleSubmit} className="mx-auto max-w-md space-y-6">
        <Campo id="codigo" etiqueta="Código del pedido" required maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="EI-2027-000123" error={errores.codigo} />
        <Campo id="email" etiqueta="Correo electrónico" type="email" autoComplete="email" required error={errores.email} />
        {mensaje && <Aviso tipo="error">{mensaje}</Aviso>}
        <button type="submit" disabled={enviando} className="boton boton-oscuro w-full disabled:opacity-60">
          {enviando ? "Buscando…" : "Rastrear"}
        </button>
      </form>

      {pedido && (
        <div
          ref={resultado}
          tabIndex={-1}
          aria-label={`Pedido ${pedido.codigo}`}
          className="mt-16 scroll-mt-44 border-t border-linea pt-12 outline-none"
        >
          <p className="text-center font-serif text-4xl">{pedido.codigo}</p>
          <p className="mt-2 text-center text-gris">
            {ESTADOS_PEDIDO[pedido.estado]} · Comprado el {formatFecha(pedido.creadoEn)}
          </p>
          <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-16">
            <section aria-labelledby="titulo-productos">
              <h2 id="titulo-productos" className="mb-5 font-serif text-3xl">Productos</h2>
              <ul className="border-t border-linea">
                {pedido.items.map((item, i) => (
                  <li key={i} className="flex justify-between gap-5 border-b border-linea py-4">
                    <span className="min-w-0">{item.nombre}</span>
                    <span className="shrink-0 text-gris">× {item.cantidad}</span>
                  </li>
                ))}
              </ul>
            </section>
            <div className="space-y-12">
              <Seguimiento pedido={pedido} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
