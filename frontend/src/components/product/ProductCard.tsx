import Link from "next/link";
import { formatCOP } from "@/lib/format";
import type { ProductSummary } from "@/lib/demo";

export default function ProductCard({ product }: { product: ProductSummary }) {
  const discount = product.offerPrice
    ? Math.round((1 - product.offerPrice / product.price) * 100)
    : 0;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-suave ring-1 ring-arena/60 transition-all duration-500 ease-lujo hover:-translate-y-1.5 hover:shadow-lujo-hover">
      <Link href={`/producto/${product.slug}`} className="flex flex-1 flex-col">
        {/* Imagen (relleno con veta de madera hasta tener fotos reales) */}
        <div className="relative aspect-[4/3] overflow-hidden bg-crema">
          <div className="veta-madera h-full w-full transition-transform duration-700 ease-lujo group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-ebano/25 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {discount > 0 && (
              <span className="rounded-full bg-caoba px-3 py-1 text-xs font-bold text-white shadow-boton">
                -{discount}%
              </span>
            )}
            {product.installation && (
              <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-nogal backdrop-blur">
                Instalación incluida
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-roble">{product.category}</p>
          <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug transition-colors duration-300 group-hover:text-caoba">
            {product.name}
          </h3>
          <div className="mt-auto flex items-baseline gap-2 pt-4">
            <span className="text-lg font-bold text-ebano">
              {formatCOP(product.offerPrice ?? product.price)}
            </span>
            {product.offerPrice && (
              <span className="text-sm text-nogal/50 line-through">{formatCOP(product.price)}</span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
