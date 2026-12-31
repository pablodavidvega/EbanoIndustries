import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Seguimiento from "@/components/pedido/Seguimiento";
import { formatFechaHora } from "@/lib/format";
import { ESTADOS_PEDIDO, type Pedido } from "@/lib/pedido";
import { exigirUsuario, getPedido } from "@/lib/sesion";
import PageHeader from "@/components/catalog/PageHeader";
import { Envio, Productos } from "@/components/pedido/DetallePedido";
import CancelarPedido from "@/components/pedido/CancelarPedido";
import PagarPedido from "@/components/pedido/PagarPedido";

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
          <Seguimiento pedido={pedido} />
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
      {pedido.pago === "PENDIENTE" ? (
        <p className="mt-6">Tu pago está en proceso. El pedido se actualizará cuando el banco confirme.</p>
      ) : pedido.pago === "APROBADO" ? (
        <p className="mt-6">Estamos revisando tu pago. No pagues de nuevo: te contactaremos.</p>
      ) : (
        <>
          {pedido.pago && <p className="mt-6">El último intento de pago no se completó. Puedes intentarlo de nuevo.</p>}
          <PagarPedido codigo={pedido.codigo} />
          <CancelarPedido codigo={pedido.codigo} />
        </>
      )}
    </div>
  );
}
