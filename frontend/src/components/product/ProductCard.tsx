import Link from "next/link";
import { formatCOP, porcentajeDescuento } from "@/lib/format";
import type { ProductoResumen } from "@/lib/api";
import ProductImage from "@/components/product/ProductImage";

export default function ProductCard({ product }: { product: ProductoResumen }) {
  const descuento = porcentajeDescuento(product.precio, product.precioOferta);

  return (
    <article className="group h-full">
      <Link href={`/producto/${product.slug}`} className="flex h-full flex-col">
        <div className="relative aspect-[4/5] overflow-hidden bg-niebla">
          <ProductImage
            imagen={product.imagen}
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="transition-transform duration-[1200ms] ease-suave group-hover:scale-[1.04]"
          />

          <div className="absolute left-0 top-4 flex flex-col items-start gap-1.5">
            {descuento > 0 && (
              <span className="bg-acento px-3 py-1.5 text-[12px] font-medium uppercase tracking-[0.15em] text-white">
                -{descuento}%
              </span>
            )}
            {!product.disponible && (
              <span className="bg-tinta px-3 py-1.5 text-[12px] font-medium uppercase tracking-[0.15em] text-white">
                Agotado
              </span>
            )}
          </div>

          <span className="absolute inset-x-0 bottom-0 translate-y-full bg-white/95 py-3.5 text-center text-[13px] font-medium uppercase tracking-[0.2em] transition-transform duration-500 ease-suave group-hover:translate-y-0">
            Ver producto
          </span>
        </div>

        <div className="flex flex-1 flex-col items-center pt-5 text-center">
          <p className="text-[12px] uppercase tracking-[0.22em] text-gris">{product.categoria.nombre}</p>
          <h3 className="mt-2 font-serif text-2xl leading-snug">{product.nombre}</h3>
          <div className="mt-2 flex flex-wrap items-baseline justify-center gap-x-3">
            <span className={product.precioOferta ? "text-acento" : ""}>
              {formatCOP(product.precioOferta ?? product.precio)}
            </span>
            {product.precioOferta && (
              <span className="text-sm text-gris line-through">{formatCOP(product.precio)}</span>
            )}
          </div>
          {product.requiereInstalacion && (
            <p className="mt-2 text-[12px] uppercase tracking-[0.18em] text-gris">Instalación incluida</p>
          )}
        </div>
      </Link>
    </article>
  );
}
