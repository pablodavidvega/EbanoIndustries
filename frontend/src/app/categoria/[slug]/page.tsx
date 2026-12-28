import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCategoria, leerOrden, leerPagina } from "@/lib/api";
import PageHeader from "@/components/catalog/PageHeader";
import ProductListing, { ProductListingSkeleton } from "@/components/catalog/ProductListing";

export async function generateMetadata({ params }: PageProps<"/categoria/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const categoria = await getCategoria(slug);
  if (!categoria) notFound();
  return { title: categoria.nombre, description: categoria.descripcion ?? undefined };
}

export default function CategoriaPage({ params, searchParams }: PageProps<"/categoria/[slug]">) {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24">
      <Suspense fallback={<Cargando />}>
        <Contenido params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Contenido({
  params,
  searchParams,
}: Pick<PageProps<"/categoria/[slug]">, "params" | "searchParams">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const categoria = await getCategoria(slug);
  if (!categoria) notFound();

  return (
    <>
      <PageHeader titulo={categoria.nombre} descripcion={categoria.descripcion} migas={[{ nombre: categoria.nombre }]} />
      <ProductListing
        pathname={`/categoria/${slug}`}
        filtro={{ categoria: slug, orden: leerOrden(sp), pagina: leerPagina(sp) }}
        mensajeVacio="Pronto tendremos productos en esta categoría"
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
