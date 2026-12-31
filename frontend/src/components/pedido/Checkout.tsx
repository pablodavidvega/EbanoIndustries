"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { carritoGuardado, refrescarCarrito } from "@/lib/carrito";
import { enviar } from "@/lib/enviar";
import { formatCOP } from "@/lib/format";
import type { Pedido } from "@/lib/pedido";
import type { Direccion, Usuario } from "@/lib/usuario";
import { precioFinal, useLineasCarrito } from "@/components/carrito/useLineasCarrito";
import { DireccionForm } from "@/components/cuenta/Direcciones";
import Campo, { Aviso, estiloCampo } from "@/components/ui/Campo";

/** Dirección, datos de quien recibe y resumen. Al confirmar crea el pedido. */
export default function Checkout({ usuario, direcciones }: { usuario: Usuario; direcciones: Direccion[] }) {
  const router = useRouter();
  const carrito = useLineasCarrito();
  const [elegida, setElegida] = useState<number>();
  const [agregando, setAgregando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string>();
  const [errores, setErrores] = useState<Record<string, string>>({});

  // Al crear el pedido el carrito queda vacío: se espera a que abra la página del pedido
  if (carrito.estado === "cargando" || (enviando && carrito.estado !== "listo")) {
    return <div className="h-96 animate-pulse bg-niebla" aria-hidden />;
  }

  if (carrito.estado === "error") {
    return (
      <div className="mx-auto max-w-xl space-y-6 text-center">
        <Aviso tipo="error">{carrito.mensaje}</Aviso>
        <button type="button" className="boton boton-linea" onClick={carrito.reintentar}>Reintentar</button>
      </div>
    );
  }

  if (carrito.estado === "vacio" || !carrito.comprable) {
    return (
      <div className="border-t border-linea py-24 text-center">
        <p className="font-serif text-3xl">
          {carrito.estado === "vacio" ? "Tu carrito está vacío" : "Revisa tu carrito"}
        </p>
        <p className="mt-3 text-gris">
          {carrito.estado === "vacio"
            ? "Agrega productos para hacer un pedido."
            : "Algunos productos se agotaron o tienen menos unidades disponibles."}
        </p>
        <Link href={carrito.estado === "vacio" ? "/" : "/carrito"} className="boton boton-linea mt-8">
          {carrito.estado === "vacio" ? "Ver muebles" : "Ir al carrito"}
        </Link>
      </div>
    );
  }

  const { lineas, subtotal: total, actualizar } = carrito;
  const direccion = direcciones.find((d) => d.id === elegida) ?? direcciones[0];
  const mostrarFormulario = agregando || !direccion;

  async function confirmar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setEnviando(true);
    setMensaje(undefined);
    setErrores({});
    await carritoGuardado();
    const res = await enviar<Pedido>("POST", "/api/pedidos", {
      direccionId: direccion?.id,
      nombre: form.get("nombre"),
      telefono: form.get("telefono"),
      notas: form.get("notas"),
      // El servidor calcula el total; este solo sirve para avisar si cambió
      totalEsperado: total,
    });
    if (res.ok) {
      router.push(`/cuenta/pedidos/${res.datos.codigo}`);
      refrescarCarrito();
      return;
    }
    setMensaje(res.mensaje);
    setErrores(res.errores);
    setEnviando(false);
    // Cambió el precio, el stock o el carrito: se muestran los datos nuevos
    if (res.status === 409) actualizar();
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_24rem] lg:gap-16">
      <div className="space-y-14">
        <section aria-labelledby="titulo-direccion">
          <h2 id="titulo-direccion" className="mb-6 font-serif text-3xl">Dirección de entrega</h2>
          {mostrarFormulario ? (
            <DireccionForm
              direccion={null}
              onCancelar={direccion ? () => setAgregando(false) : undefined}
              onGuardado={(guardada) => {
                setElegida(guardada.id);
                setAgregando(false);
                router.refresh();
              }}
            />
          ) : (
            <>
              <fieldset className="space-y-3">
                <legend className="sr-only">Elige la dirección de entrega</legend>
                {direcciones.map((d) => (
                  <label
                    key={d.id}
                    className="flex cursor-pointer items-start gap-4 border border-linea p-5 transition-colors has-checked:border-tinta"
                  >
                    <input
                      type="radio"
                      name="direccion"
                      className="mt-1.5 accent-tinta"
                      checked={d.id === direccion.id}
                      onChange={() => setElegida(d.id)}
                    />
                    <span className="min-w-0 break-words">
                      {d.direccion}
                      {d.detalle && <span className="block text-sm text-gris">{d.detalle}</span>}
                      <span className="block text-sm text-gris">{d.ciudad}, {d.departamento}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <button type="button" className="subrayado mt-5 py-2 text-sm" onClick={() => setAgregando(true)}>
                Usar otra dirección
              </button>
            </>
          )}
        </section>

        <section aria-labelledby="titulo-recibe">
          <h2 id="titulo-recibe" className="mb-6 font-serif text-3xl">Quién recibe</h2>
          <form id="form-pedido" onSubmit={confirmar} className="space-y-6">
            <Campo id="envio-nombre" name="nombre" etiqueta="Nombre completo" autoComplete="name" required maxLength={120} defaultValue={usuario.nombre} error={errores.nombre} />
            <Campo id="envio-telefono" name="telefono" etiqueta="Teléfono de contacto" type="tel" autoComplete="tel" required defaultValue={usuario.telefono ?? direccion?.telefono ?? ""} ayuda="Para coordinar la entrega" error={errores.telefono} />
            <div>
              <label htmlFor="envio-notas" className="text-sm">Indicaciones para la entrega (opcional)</label>
              <textarea id="envio-notas" name="notas" rows={3} maxLength={500} className={estiloCampo} placeholder="Horario, portería, ascensor…" />
              {errores.notas && <p className="mt-1.5 text-sm text-red-700">{errores.notas}</p>}
            </div>
          </form>
        </section>
      </div>

      <section aria-labelledby="titulo-resumen" className="h-fit bg-niebla p-6 md:p-7 lg:sticky lg:top-44">
        <h2 id="titulo-resumen" className="font-serif text-3xl">Resumen</h2>
        <ul className="mt-6 space-y-4 border-t border-linea pt-5">
          {lineas.map(({ producto, cantidad }) => (
            <li key={producto.id} className="flex justify-between gap-4 text-sm">
              <span className="min-w-0">
                {producto.nombre} <span className="text-gris">× {cantidad}</span>
              </span>
              <span className="shrink-0">{formatCOP(precioFinal(producto) * cantidad)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-3 border-t border-linea pt-5">
          <div className="flex justify-between gap-4 text-sm">
            <dt className="text-gris">Envío e instalación</dt>
            <dd>Incluidos</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt>Total</dt>
            <dd className="text-xl" aria-live="polite">{formatCOP(total)}</dd>
          </div>
        </dl>
        {mensaje && <div className="mt-5"><Aviso tipo="error">{mensaje}</Aviso></div>}
        <button
          type="submit"
          form="form-pedido"
          disabled={enviando || mostrarFormulario}
          className="boton boton-oscuro mt-7 w-full px-4 disabled:pointer-events-none disabled:opacity-50"
        >
          {enviando ? "Un momento…" : "Confirmar pedido"}
        </button>
        <p className="mt-4 text-sm text-gris">
          {mostrarFormulario
            ? "Guarda la dirección de entrega para confirmar."
            : "Reservamos tus productos mientras haces el pago."}
        </p>
      </section>
    </div>
  );
}
