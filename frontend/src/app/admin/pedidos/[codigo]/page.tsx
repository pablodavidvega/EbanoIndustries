import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatFechaHora } from "@/lib/format";
import { ESTADOS_PEDIDO } from "@/lib/pedido";
import { exigirAdmin, getPedidoAdmin } from "@/lib/sesion";
import AccionesPedido from "@/components/admin/AccionesPedido";
import InstalacionAdmin from "@/components/admin/InstalacionAdmin";
import PagosAdmin from "@/components/admin/PagosAdmin";
import PageHeader from "@/components/catalog/PageHeader";
import { Envio, Productos } from "@/components/pedido/DetallePedido";
import Seguimiento from "@/components/pedido/Seguimiento";

export const metadata: Metadata = { title: "Pedido · Administración", robots: { index: false } };

type Props = PageProps<"/admin/pedidos/[codigo]">;

export default function PedidoAdminPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24">
      <Suspense fallback={<div className="mt-16 h-96 animate-pulse bg-niebla" />}>
        <Contenido params={params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: Pick<Props, "params">) {
  const { codigo } = await params;
  await exigirAdmin(`/admin/pedidos/${encodeURIComponent(codigo)}`);
  const datos = await getPedidoAdmin(codigo);
  if (!datos) notFound();
  const { pedido, cliente } = datos;

  return (
    <>
      <PageHeader
        titulo={pedido.codigo}
        descripcion={`${ESTADOS_PEDIDO[pedido.estado]} · ${formatFechaHora(pedido.creadoEn)}`}
        migas={[
          { nombre: "Administración", href: "/admin" },
          { nombre: "Pedidos", href: "/admin/pedidos" },
          { nombre: pedido.codigo },
        ]}
      />
      <div className="grid gap-14 lg:grid-cols-[1fr_22rem] lg:gap-16">
        <div className="min-w-0 space-y-14">
          {/* key: al cambiar de estado los formularios empiezan limpios */}
          <AccionesPedido key={pedido.estado} datos={datos} />
          {pedido.instalacion && <InstalacionAdmin key={`${pedido.instalacion.historial.length}`} datos={datos} />}
          {datos.pagos.length > 0 && <PagosAdmin datos={datos} />}
          <Productos pedido={pedido} />
        </div>
        <div className="min-w-0 space-y-12">
          <section aria-labelledby="titulo-cliente" className="break-words">
            <h2 id="titulo-cliente" className="mb-4 font-serif text-3xl">Cliente</h2>
            <p>{cliente.nombre}</p>
            <p className="text-sm"><a href={`mailto:${cliente.email}`} className="subrayado">{cliente.email}</a></p>
            {cliente.telefono && <p className="text-sm text-gris">{cliente.telefono}</p>}
            {cliente.documento && <p className="text-sm text-gris">Documento: {cliente.documento}</p>}
          </section>
          <Envio pedido={pedido} />
          <Seguimiento pedido={pedido} />
        </div>
      </div>
    </>
  );
}
