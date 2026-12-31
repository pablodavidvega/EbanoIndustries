"use client";

import { useState, type FormEvent } from "react";
import { ESTADOS_PEDIDO, type EstadoPedido, type PedidoAdmin } from "@/lib/pedido";
import { useAccion } from "@/components/admin/useAccion";
import { Aviso, estiloCampo } from "@/components/ui/Campo";

/** Cambia el estado del pedido. Solo muestra los cambios que la API permite. */
export default function AccionesPedido({ datos }: { datos: PedidoAdmin }) {
  const { pedido, siguientes, sePuedeSimularPago } = datos;
  const { enviando, mensaje, errores, ejecutar } = useAccion();
  const [cancelando, setCancelando] = useState(false);
  const ruta = `/api/admin/pedidos/${pedido.codigo}`;
  const siguiente = siguientes.find((e) => e !== "CANCELADO");
  const pagado = pedido.estado !== "PENDIENTE_PAGO";

  function cambiar(event: FormEvent<HTMLFormElement>, estado: EstadoPedido) {
    event.preventDefault();
    void ejecutar("POST", `${ruta}/estado`, { estado, nota: new FormData(event.currentTarget).get("nota") });
  }

  if (siguientes.length === 0) return null;

  return (
    <section aria-labelledby="titulo-estado" className="bg-niebla p-6 md:p-8">
      <h2 id="titulo-estado" className="font-serif text-3xl">Estado del pedido</h2>
      <p className="mt-2 text-gris">{ESTADOS_PEDIDO[pedido.estado]}</p>
      {mensaje && <div className="mt-5"><Aviso tipo="error">{mensaje}</Aviso></div>}

      {cancelando ? (
        <form onSubmit={(e) => cambiar(e, "CANCELADO")} className="mt-6 space-y-5">
          <Nota etiqueta="Motivo de la cancelación" requerida error={errores.nota} />
          <p className="text-sm text-gris">
            El stock vuelve al catálogo.
            {pagado && " El dinero no se devuelve solo: haz la devolución desde Wompi."}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={enviando} className="boton boton-oscuro px-6 disabled:opacity-60">
              {enviando ? "Un momento…" : "Confirmar cancelación"}
            </button>
            <button type="button" className="boton boton-linea px-6" onClick={() => setCancelando(false)}>Volver</button>
          </div>
        </form>
      ) : (
        <>
          {siguiente && (
            <form onSubmit={(e) => cambiar(e, siguiente)} className="mt-6 space-y-5">
              <Nota etiqueta="Nota (opcional)" error={errores.nota} />
              <button type="submit" disabled={enviando} className="boton boton-oscuro px-6 disabled:opacity-60">
                {enviando ? "Un momento…" : `Pasar a ${ESTADOS_PEDIDO[siguiente].toLowerCase()}`}
              </button>
            </form>
          )}
          {!pagado && (
            <p className="mt-4 text-sm text-gris">Pasará a pagado cuando Wompi confirme el pago.</p>
          )}
          {sePuedeSimularPago && (
            <button
              type="button"
              disabled={enviando}
              className="boton boton-linea mt-5 px-6 disabled:opacity-60"
              onClick={() => void ejecutar("POST", `${ruta}/simular-pago`)}
            >
              Simular pago (solo pruebas)
            </button>
          )}
          {siguientes.includes("CANCELADO") && (
            <p className="mt-5">
              <button type="button" className="subrayado py-2 text-sm text-red-700" onClick={() => setCancelando(true)}>
                Cancelar pedido
              </button>
            </p>
          )}
        </>
      )}
    </section>
  );
}

function Nota({ etiqueta, requerida, error }: { etiqueta: string; requerida?: boolean; error?: string }) {
  return (
    <div>
      <label htmlFor="nota" className="text-sm">{etiqueta}</label>
      <textarea id="nota" name="nota" rows={2} maxLength={500} required={requerida} className={estiloCampo} />
      <p className={`mt-1.5 text-sm ${error ? "text-red-700" : "text-gris"}`}>
        {error ?? "El cliente la verá en el seguimiento."}
      </p>
    </div>
  );
}
