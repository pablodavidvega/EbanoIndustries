import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatDia } from "@/lib/format";
import { ESTADOS_INSTALACION, ESTADOS_PEDIDO, type FilaInstalacion } from "@/lib/pedido";
import { exigirAdmin, getInstalaciones } from "@/lib/sesion";
import PageHeader from "@/components/catalog/PageHeader";

export const metadata: Metadata = { title: "Instalaciones · Administración", robots: { index: false } };

export default function InstalacionesPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-24">
      <PageHeader
        titulo="Instalaciones"
        descripcion="Las que faltan por agendar y las próximas visitas."
        migas={[{ nombre: "Administración", href: "/admin" }, { nombre: "Instalaciones" }]}
      />
      <Suspense fallback={<div className="h-96 animate-pulse bg-niebla" />}>
        <Agenda />
      </Suspense>
    </div>
  );
}

async function Agenda() {
  await exigirAdmin("/admin/instalaciones");
  const instalaciones = await getInstalaciones();
  // Ya vienen ordenadas: primero sin fecha y luego por día
  const dias = Map.groupBy(instalaciones, (i) => i.fecha ?? "");

  if (dias.size === 0) {
    return <p className="border-t border-linea py-20 text-center font-serif text-3xl">No hay instalaciones pendientes</p>;
  }

  return (
    <div className="space-y-14">
      {[...dias].map(([dia, filas]) => (
        <section key={dia} aria-labelledby={`dia-${dia}`}>
          <h2 id={`dia-${dia}`} className="mb-4 font-serif text-3xl first-letter:uppercase">
            {dia ? formatDia(dia) : "Por agendar"}
          </h2>
          <ul className="border-t border-linea">
            {filas.map((fila) => <Fila key={fila.codigo} fila={fila} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Fila({ fila }: { fila: FilaInstalacion }) {
  return (
    <li className="border-b border-linea">
      <Link
        href={`/admin/pedidos/${fila.codigo}`}
        className="grid gap-x-6 gap-y-1 px-1 py-5 transition-colors hover:bg-niebla md:grid-cols-[1fr_1.5fr_1fr] md:px-4"
      >
        <span>
          {fila.franja ?? "Sin fecha"}
          <span className="block text-sm text-gris">{fila.codigo}</span>
        </span>
        <span className="min-w-0 break-words">
          {fila.cliente} · {fila.telefono}
          <span className="block text-sm text-gris">{fila.direccion}, {fila.ciudad}</span>
        </span>
        <span>
          {ESTADOS_INSTALACION[fila.estado]}
          <span className="block text-sm text-gris">
            {fila.tecnico ?? "Sin técnico"} · Pedido {ESTADOS_PEDIDO[fila.estadoPedido].toLowerCase()}
          </span>
        </span>
      </Link>
    </li>
  );
}
