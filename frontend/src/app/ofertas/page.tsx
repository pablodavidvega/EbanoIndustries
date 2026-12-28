import type { Metadata } from "next";
import { Suspense } from "react";
import { leerOrden, leerPagina } from "@/lib/api";
import PageHeader from "@/components/catalog/PageHeader";
import ProductListing, { ProductListingSkeleton } from "@/components/catalog/ProductListing";

export const metadata: Metadata = {
  title: "Ofertas del mes",
  description: "Descuentos especiales en muebles por tiempo limitado.",
};

export default function OfertasPage({ searchParams }: PageProps<"/ofertas">) {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24">
      {/* El encabezado es estático y se prerenderiza; el listado se carga al pedir la página */}
      <PageHeader
        titulo="Ofertas del mes"
        descripcion="Piezas seleccionadas con precio especial por tiempo limitado."
        migas={[{ nombre: "Ofertas del mes" }]}
      />
      <Suspense fallback={<ProductListingSkeleton />}>
        <Listado searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Listado({ searchParams }: Pick<PageProps<"/ofertas">, "searchParams">) {
  const sp = await searchParams;
  return (
    <ProductListing
      pathname="/ofertas"
      filtro={{ ofertas: true, orden: leerOrden(sp), pagina: leerPagina(sp) }}
      mensajeVacio="Este mes no tenemos ofertas activas"
    />
  );
}
