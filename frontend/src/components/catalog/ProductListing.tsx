import Link from "next/link";
import { getProductos, type FiltroProductos } from "@/lib/api";
import ProductCard from "@/components/product/ProductCard";
import SortSelect from "@/components/catalog/SortSelect";
import Pagination from "@/components/catalog/Pagination";

type Props = {
  pathname: string;
  filtro: FiltroProductos;
  /** Parámetros a conservar en los enlaces de paginación (ej. { q: "sofa" }). */
  params?: Record<string, string>;
  mensajeVacio?: string;
};

const POR_PAGINA = 12;

/** Barra de resultados + grilla + paginación. Se reutiliza en categoría, búsqueda y ofertas. */
export default async function ProductListing({ pathname, filtro, params = {}, mensajeVacio }: Props) {
  const pagina = filtro.pagina ?? 1;
  const resultado = await getProductos({ ...filtro, tamano: POR_PAGINA });
  const linkParams = { ...params, ...(filtro.orden && filtro.orden !== "relevancia" ? { orden: filtro.orden } : {}) };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-y border-linea py-4">
        <p className="text-[13px] uppercase tracking-[0.15em] text-gris">
          {resultado.total} {resultado.total === 1 ? "producto" : "productos"}
        </p>
        <SortSelect value={filtro.orden ?? "relevancia"} />
      </div>

      {resultado.items.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-serif text-3xl">{mensajeVacio ?? "No encontramos productos"}</p>
          <p className="mt-3 text-gris">Prueba con otra búsqueda o explora nuestras categorías.</p>
          <Link href="/" className="boton boton-linea mt-8">
            Volver al inicio
          </Link>
        </div>
      ) : (
        <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-14 lg:grid-cols-4 lg:gap-x-8">
          {resultado.items.map((producto) => (
            <li key={producto.id}>
              <ProductCard product={producto} />
            </li>
          ))}
        </ul>
      )}

      <Pagination pathname={pathname} params={linkParams} pagina={pagina} totalPaginas={resultado.totalPages} />
    </>
  );
}

/** Esqueleto mientras cargan los productos. */
export function ProductListingSkeleton() {
  return (
    <>
      <div className="h-[62px] border-y border-linea" />
      <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-14 lg:grid-cols-4 lg:gap-x-8" aria-hidden>
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i}>
            <div className="aspect-[4/5] animate-pulse bg-niebla" />
            <div className="mx-auto mt-5 h-3 w-1/3 animate-pulse bg-niebla" />
            <div className="mx-auto mt-3 h-5 w-2/3 animate-pulse bg-niebla" />
          </li>
        ))}
      </ul>
    </>
  );
}
