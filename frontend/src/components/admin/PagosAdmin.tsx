"use client";

import { formatCOP, formatFechaHora } from "@/lib/format";
import { ESTADOS_PAGO, type PedidoAdmin } from "@/lib/pedido";
import { useAccion } from "@/components/admin/useAccion";
import { Aviso } from "@/components/ui/Campo";

/** Pagos que llegaron a Wompi y devoluciones por hacer. */
export default function PagosAdmin({ datos }: { datos: PedidoAdmin }) {
  const { enviando, mensaje, ejecutar } = useAccion();

  return (
    <section aria-labelledby="titulo-pagos">
      <h2 id="titulo-pagos" className="mb-6 font-serif text-3xl">Pagos</h2>
      {mensaje && <div className="mb-5"><Aviso tipo="error">{mensaje}</Aviso></div>}
      <ul className="border-t border-linea">
        {datos.pagos.map((p) => (
          <li key={p.id} className="border-b border-linea py-5">
            <div className="flex justify-between gap-5">
              <span className="min-w-0 break-words">
                {ESTADOS_PAGO[p.estado]}{p.metodo && ` · ${p.metodo}`}
                <span className="block text-sm text-gris">{formatFechaHora(p.fecha)}</span>
                <span className="block text-sm text-gris">Transacción {p.transaccionId}</span>
              </span>
              <span className="shrink-0">{formatCOP(p.monto)}</span>
            </div>
            {p.devolucion && (
              <div className="mt-4 border-l-2 border-acento bg-acento-claro px-4 py-3 text-sm">
                <p className="font-medium">{p.devolucion === "PENDIENTE" ? "Por devolver" : "Devolución hecha"}</p>
                {p.novedad && <p className="mt-1">{p.novedad}</p>}
                {p.devolucion === "PENDIENTE" && (
                  <button
                    type="button"
                    disabled={enviando}
                    className="subrayado mt-1 py-2 text-left disabled:opacity-60"
                    onClick={() => void ejecutar("POST", `/api/admin/pedidos/${datos.pedido.codigo}/pagos/${p.id}/devuelto`)}
                  >
                    Ya hice la devolución en Wompi
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
