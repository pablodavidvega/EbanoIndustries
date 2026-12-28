import type { Metadata } from "next";
import { Suspense } from "react";
import { leerOrden, leerPagina, leerTexto } from "@/lib/api";
import PageHeader from "@/components/catalog/PageHeader";
import ProductListing, { ProductListingSkeleton } from "@/components/catalog/ProductListing";

export const metadata: Metadata = {
  title: "Buscar",
  robots: { index: false },
};

export default function BuscarPage({ searchParams }: PageProps<"/buscar">) {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24">
      <Suspense fallback={<Cargando />}>
        <Resultados searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Resultados({ searchParams }: Pick<PageProps<"/buscar">, "searchParams">) {
  const sp = await searchParams;
  const q = leerTexto(sp, "q")?.slice(0, 100);

  if (!q) {
    return (
      <>
        <PageHeader titulo="Buscar" migas={[{ nombre: "Buscar" }]} />
        <form action="/buscar" role="search" className="mx-auto flex max-w-xl gap-0">
          <label htmlFor="q-pagina" className="sr-only">Buscar productos</label>
          <input
            id="q-pagina"
            name="q"
            type="search"
            placeholder="Sofás, comedores, camas…"
            className="min-w-0 flex-1 border border-linea px-4 py-3.5 outline-none focus:border-tinta"
          />
          <button type="submit" className="boton boton-oscuro">Buscar</button>
        </form>
      </>
    );
  }

  return (
    <>
      <PageHeader titulo={`“${q}”`} descripcion="Resultados de tu búsqueda" migas={[{ nombre: "Buscar" }]} />
      <ProductListing
        pathname="/buscar"
        params={{ q }}
        filtro={{ q, orden: leerOrden(sp), pagina: leerPagina(sp) }}
        mensajeVacio={`No encontramos resultados para “${q}”`}
      />
    </>
  );
}

function Cargando() {
  return (
    <>
      <div className="py-12 md:py-16">
        <div className="mx-auto h-14 w-64 animate-pulse bg-niebla" />
      </div>
      <ProductListingSkeleton />
    </>
  );
}
