import { formatCOP } from "@/lib/format";
import type { Pedido } from "@/lib/pedido";

/** Partes del detalle de un pedido que comparten la cuenta del cliente y el panel. */
export function Productos({ pedido }: { pedido: Pedido }) {
  return (
    <section aria-labelledby="titulo-productos">
      <h2 id="titulo-productos" className="mb-6 font-serif text-3xl">Productos</h2>
      <ul className="border-t border-linea">
        {pedido.items.map((item) => (
          <li key={item.sku} className="flex justify-between gap-5 border-b border-linea py-5">
            <span className="min-w-0">
              {item.nombre}
              <span className="block text-sm text-gris">
                {item.cantidad} × {formatCOP(item.precioUnitario)} · Ref. {item.sku}
              </span>
            </span>
            <span className="shrink-0">{formatCOP(item.subtotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-6 space-y-3">
        {pedido.descuento > 0 && (
          <>
            <Fila nombre="Subtotal" valor={formatCOP(pedido.subtotal)} />
            <Fila nombre="Descuento por ofertas" valor={`− ${formatCOP(pedido.descuento)}`} />
          </>
        )}
        <Fila nombre="Envío e instalación" valor={pedido.costoEnvio > 0 ? formatCOP(pedido.costoEnvio) : "Incluidos"} />
        <div className="flex items-baseline justify-between gap-4 border-t border-linea pt-4">
          <dt>Total</dt>
          <dd className="text-xl">{formatCOP(pedido.total)}</dd>
        </div>
      </dl>
    </section>
  );
}

function Fila({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="text-gris">{nombre}</dt>
      <dd>{valor}</dd>
    </div>
  );
}

export function Envio({ pedido: { envio, notas } }: { pedido: Pedido }) {
  return (
    <section aria-labelledby="titulo-envio" className="break-words">
      <h2 id="titulo-envio" className="mb-4 font-serif text-3xl">Entrega</h2>
      <p>{envio.nombre}</p>
      <p className="text-sm text-gris">{envio.telefono}</p>
      <p className="mt-3">{envio.direccion}</p>
      {envio.detalle && <p className="text-sm text-gris">{envio.detalle}</p>}
      <p className="text-sm text-gris">{envio.ciudad}, {envio.departamento}</p>
      {notas && <p className="mt-3 whitespace-pre-line text-sm text-gris">{notas}</p>}
    </section>
  );
}
