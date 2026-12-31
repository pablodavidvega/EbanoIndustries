import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatCOP, formatFecha } from "@/lib/format";
import { ESTADOS_PEDIDO } from "@/lib/pedido";
import { exigirUsuario, getPedidos } from "@/lib/sesion";
import PageHeader from "@/components/catalog/PageHeader";

export const metadata: Metadata = { title: "Mis pedidos", robots: { index: false } };

export default function PedidosPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 pb-24">
      <PageHeader titulo="Mis pedidos" migas={[{ nombre: "Mi cuenta", href: "/cuenta" }, { nombre: "Mis pedidos" }]} />
      <Suspense fallback={<div className="h-64 animate-pulse bg-niebla" />}>
        <Lista />
      </Suspense>
    </div>
  );
}

async function Lista() {
  await exigirUsuario("/cuenta/pedidos");
  const pedidos = await getPedidos();

  if (pedidos.length === 0) {
    return (
      <div className="border-t border-linea py-24 text-center">
        <p className="font-serif text-3xl">Aún no tienes pedidos</p>
        <Link href="/" className="boton boton-linea mt-8">Ver muebles</Link>
      </div>
    );
  }

  return (
    <ul className="border-t border-linea">
      {pedidos.map((p) => (
        <li key={p.codigo} className="border-b border-linea">
          <Link
            href={`/cuenta/pedidos/${p.codigo}`}
            className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-6 transition-colors hover:text-acento"
          >
            <span>
              <span className="block font-serif text-2xl">{p.codigo}</span>
              <span className="text-sm text-gris">
                {formatFecha(p.creadoEn)} · {p.unidades} {p.unidades === 1 ? "producto" : "productos"}
              </span>
            </span>
            <span className="sm:text-right">
              <span className="block">{formatCOP(p.total)}</span>
              <span className="text-sm text-gris">{ESTADOS_PEDIDO[p.estado]}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
