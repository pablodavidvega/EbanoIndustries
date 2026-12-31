import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatCOP, formatFechaHora } from "@/lib/format";
import { ESTADOS_PEDIDO, type Pedido } from "@/lib/pedido";
import { exigirUsuario, getPedido } from "@/lib/sesion";
import PageHeader from "@/components/catalog/PageHeader";
import CancelarPedido from "@/components/pedido/CancelarPedido";

export const metadata: Metadata = { title: "Pedido", robots: { index: false } };

export default function PedidoPage({ params }: PageProps<"/cuenta/pedidos/[codigo]">) {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-24">
      <Suspense fallback={<div className="mt-16 h-96 animate-pulse bg-niebla" />}>
        <Contenido params={params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: Pick<PageProps<"/cuenta/pedidos/[codigo]">, "params">) {
  const { codigo } = await params;
  await exigirUsuario(`/cuenta/pedidos/${encodeURIComponent(codigo)}`);
  const pedido = await getPedido(codigo);
  if (!pedido) notFound();

  return (
    <>
      <PageHeader
        titulo={pedido.codigo}
        descripcion={ESTADOS_PEDIDO[pedido.estado]}
        migas={[
          { nombre: "Mi cuenta", href: "/cuenta" },
          { nombre: "Mis pedidos", href: "/cuenta/pedidos" },
          { nombre: pedido.codigo },
        ]}
      />
      {pedido.estado === "PENDIENTE_PAGO" && <PorPagar pedido={pedido} />}
      <div className="grid gap-14 lg:grid-cols-[1fr_20rem] lg:gap-16">
        <Productos pedido={pedido} />
        <div className="space-y-12">
          <Envio pedido={pedido} />
          <Historial pedido={pedido} />
        </div>
      </div>
    </>
  );
}

function PorPagar({ pedido }: { pedido: Pedido }) {
  return (
    <div className="mb-14 bg-niebla p-6 text-center md:p-8">
      <p className="font-serif text-2xl md:text-3xl">Recibimos tu pedido</p>
      {pedido.venceEn && (
        <p className="mx-auto mt-3 max-w-xl text-gris">
          Tus productos están reservados hasta el {formatFechaHora(pedido.venceEn)} y, si no recibimos el pago
          antes, el pedido se cancela.
        </p>
      )}
      {/* El pago con Wompi es la parte 4 del paso 5 */}
      <button type="button" disabled className="boton boton-oscuro mt-6 cursor-not-allowed px-5 opacity-50">
        Pagar (muy pronto)
      </button>
      <CancelarPedido codigo={pedido.codigo} />
    </div>
  );
}

function Productos({ pedido }: { pedido: Pedido }) {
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

function Envio({ pedido: { envio, notas } }: { pedido: Pedido }) {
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

function Historial({ pedido }: { pedido: Pedido }) {
  return (
    <section aria-labelledby="titulo-historial">
      <h2 id="titulo-historial" className="mb-4 font-serif text-3xl">Seguimiento</h2>
      <ol className="space-y-5 border-l border-linea pl-5">
        {pedido.historial.map((paso, i) => (
          <li key={i}>
            <p>{ESTADOS_PEDIDO[paso.estado]}</p>
            <p className="text-sm text-gris">{formatFechaHora(paso.fecha)}</p>
            {paso.nota && <p className="text-sm text-gris">{paso.nota}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
