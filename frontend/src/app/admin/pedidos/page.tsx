import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { leerPagina, leerTexto } from "@/lib/catalogo";
import { formatCOP, formatFechaHora } from "@/lib/format";
import { ESTADOS_INSTALACION, ESTADOS_PEDIDO, type EstadoPedido } from "@/lib/pedido";
import { exigirAdmin, getPedidosAdmin } from "@/lib/sesion";
import PageHeader from "@/components/catalog/PageHeader";
import Pagination from "@/components/catalog/Pagination";

export const metadata: Metadata = { title: "Pedidos · Administración", robots: { index: false } };

type Props = PageProps<"/admin/pedidos">;

export default function PedidosAdminPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24">
      <PageHeader titulo="Pedidos" migas={[{ nombre: "Administración", href: "/admin" }, { nombre: "Pedidos" }]} />
      <Suspense fallback={<div className="h-96 animate-pulse bg-niebla" />}>
        <Listado searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Listado({ searchParams }: Pick<Props, "searchParams">) {
  await exigirAdmin("/admin/pedidos");
  const sp = await searchParams;
  const leido = leerTexto(sp, "estado");
  const estado = leido && leido in ESTADOS_PEDIDO ? (leido as EstadoPedido) : undefined;
  const q = leerTexto(sp, "q")?.slice(0, 100);
  const devolver = leerTexto(sp, "porDevolver") === "true";
  const pagina = leerPagina(sp);
  const { pagina: resultado, conteos, porDevolver } = await getPedidosAdmin({ estado, q, porDevolver: devolver, pagina });
  const params = { ...(estado && { estado }), ...(q && { q }), ...(devolver && { porDevolver: "true" }) };

  return (
    <>
      {devolver ? (
        <p className="mb-8 border-l-2 border-acento bg-acento-claro px-4 py-3 text-sm">
          Solo pedidos con dinero por devolver. <Link href="/admin/pedidos" className="subrayado py-2">Ver todos</Link>
        </p>
      ) : porDevolver > 0 && (
        <p className="mb-8 border-l-2 border-acento bg-acento-claro px-4 py-3 text-sm">
          {porDevolver === 1 ? "Hay 1 pedido" : `Hay ${porDevolver} pedidos`} con dinero por devolver.{" "}
          <Link href="/admin/pedidos?porDevolver=true" className="subrayado py-2">Revisar</Link>
        </p>
      )}
      <form action="/admin/pedidos" role="search" className="flex flex-col gap-3 sm:flex-row">
        {estado && <input type="hidden" name="estado" value={estado} />}
        <label htmlFor="q-pedidos" className="sr-only">Buscar pedidos</label>
        <input
          id="q-pedidos"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Código, nombre, correo o teléfono"
          className="min-w-0 flex-1 border border-linea px-4 py-3 outline-none focus:border-tinta"
        />
        <button type="submit" className="boton boton-oscuro">Buscar</button>
      </form>

      <nav aria-label="Filtrar por estado" className="mt-6">
        <ul className="flex flex-wrap gap-2 text-sm">
          <Filtro nombre="Todos" total={Object.values(conteos).reduce((a, b) => a + b, 0)} activo={!estado} q={q} />
          {(Object.keys(ESTADOS_PEDIDO) as EstadoPedido[]).map((e) => (
            <Filtro key={e} estado={e} nombre={ESTADOS_PEDIDO[e]} total={conteos[e] ?? 0} activo={estado === e} q={q} />
          ))}
        </ul>
      </nav>

      {resultado.items.length === 0 ? (
        <p className="mt-10 border-t border-linea py-20 text-center font-serif text-3xl">No hay pedidos</p>
      ) : (
        <ul className="mt-10 border-t border-linea">
          {resultado.items.map((p) => (
            <li key={p.codigo} className="border-b border-linea">
              <Link
                href={`/admin/pedidos/${p.codigo}`}
                className="grid gap-x-6 gap-y-1 px-1 py-5 transition-colors hover:bg-niebla md:grid-cols-[1.2fr_1.5fr_1.2fr_auto] md:items-center md:px-4"
              >
                <span>
                  <span className="block font-medium">{p.codigo}</span>
                  <span className="text-sm text-gris">{formatFechaHora(p.creadoEn)}</span>
                </span>
                <span className="min-w-0 break-words">
                  {p.cliente}
                  <span className="block text-sm text-gris">{p.ciudad}</span>
                </span>
                <span>
                  {ESTADOS_PEDIDO[p.estado]}
                  {p.instalacion && (
                    <span className="block text-sm text-gris">Instalación: {ESTADOS_INSTALACION[p.instalacion].toLowerCase()}</span>
                  )}
                </span>
                <span className="md:text-right">
                  {formatCOP(p.total)}
                  <span className="block text-sm text-gris">{p.unidades} {p.unidades === 1 ? "producto" : "productos"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination pathname="/admin/pedidos" params={params} pagina={pagina} totalPaginas={resultado.totalPages} />
    </>
  );
}

function Filtro({ nombre, estado, total, activo, q }: { nombre: string; estado?: EstadoPedido; total: number; activo: boolean; q?: string }) {
  const params = new URLSearchParams({ ...(estado && { estado }), ...(q && { q }) }).toString();
  return (
    <li>
      <Link
        href={`/admin/pedidos${params && `?${params}`}`}
        aria-current={activo ? "true" : undefined}
        className={`flex min-h-11 items-center gap-2 border px-4 transition-colors ${
          activo ? "border-tinta bg-tinta text-white" : "border-linea hover:border-tinta"
        }`}
      >
        {nombre} <span className={activo ? "text-white/70" : "text-gris"}>{total}</span>
      </Link>
    </li>
  );
}
