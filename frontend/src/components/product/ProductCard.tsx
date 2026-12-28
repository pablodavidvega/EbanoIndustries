import Link from "next/link";
import { formatCOP } from "@/lib/format";
import type { ProductSummary } from "@/lib/demo";

export default function ProductCard({ product }: { product: ProductSummary }) {
  const discount = product.offerPrice
    ? Math.round((1 - product.offerPrice / product.price) * 100)
    : 0;

  return (
    <article className="group h-full">
      <Link href={`/producto/${product.slug}`} className="flex h-full flex-col">
        {/* Foto lifestyle (relleno cálido hasta tener fotos reales) */}
        <div className="relative aspect-[4/5] overflow-hidden bg-niebla">
          <div className="foto-calida h-full w-full transition-transform duration-[1200ms] ease-suave group-hover:scale-[1.04]" />

          {discount > 0 && (
            <span className="absolute left-0 top-4 bg-acento px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.15em] text-white">
              -{discount}%
            </span>
          )}

          <span className="absolute inset-x-0 bottom-0 translate-y-full bg-white/95 py-3 text-center text-[11px] font-medium uppercase tracking-[0.2em] transition-transform duration-500 ease-suave group-hover:translate-y-0">
            Ver producto
          </span>
        </div>

        <div className="flex flex-1 flex-col items-center pt-5 text-center">
          <p className="text-[10px] uppercase tracking-[0.22em] text-gris">{product.category}</p>
          <h3 className="mt-2 font-serif text-xl leading-snug">{product.name}</h3>
          <div className="mt-2 flex items-baseline gap-2.5 text-sm">
            <span className={product.offerPrice ? "text-acento" : ""}>
              {formatCOP(product.offerPrice ?? product.price)}
            </span>
            {product.offerPrice && (
              <span className="text-xs text-gris line-through">{formatCOP(product.price)}</span>
            )}
          </div>
          {product.installation && (
            <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-gris">Instalación incluida</p>
          )}
        </div>
      </Link>
    </article>
  );
}
