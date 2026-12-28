import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProducto, getProductos, type ProductoDetalle } from "@/lib/api";
import { formatCOP, formatFecha, formatMedidas, porcentajeDescuento } from "@/lib/format";
import { whatsappLink } from "@/lib/site";
import { Breadcrumbs } from "@/components/catalog/PageHeader";
import ProductGallery from "@/components/product/ProductGallery";
import ProductCard from "@/components/product/ProductCard";
import SectionTitle from "@/components/ui/SectionTitle";
import { WhatsAppIcon } from "@/components/icons";

export async function generateMetadata({ params }: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const producto = await getProducto(slug);
  if (!producto) notFound();
  return {
    title: producto.nombre,
    description: producto.descripcion?.slice(0, 160),
    openGraph: producto.imagenes[0] ? { images: [producto.imagenes[0].url] } : undefined,
  };
}

export default function ProductoPage({ params }: PageProps<"/producto/[slug]">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: Pick<PageProps<"/producto/[slug]">, "params">) {
  const { slug } = await params;
  const producto = await getProducto(slug);
  if (!producto) notFound();

  return (
    <>
      <article className="mx-auto grid max-w-7xl gap-10 px-5 py-10 lg:grid-cols-2 lg:gap-16 lg:py-14">
        <ProductGallery imagenes={producto.imagenes} nombre={producto.nombre} />
        <Ficha producto={producto} />
      </article>
      <Relacionados producto={producto} />
    </>
  );
}

function Ficha({ producto }: { producto: ProductoDetalle }) {
  const descuento = porcentajeDescuento(producto.precio, producto.precioOferta);
  const medidas = formatMedidas(producto.medidas.anchoCm, producto.medidas.altoCm, producto.medidas.profundidadCm);
  const especificaciones = [
    ["Medidas (ancho × alto × fondo)", medidas],
    ["Material", producto.material],
    ["Color", producto.color],
    ["Peso", producto.medidas.pesoKg != null ? `${Number(producto.medidas.pesoKg)} kg` : null],
    ["Instalación", producto.requiereInstalacion ? "Incluida, la hace nuestro equipo" : "No requiere"],
    ["Referencia", producto.sku],
  ].filter((fila): fila is [string, string] => Boolean(fila[1]));

  return (
    <div className="lg:sticky lg:top-40 lg:self-start">
      <Breadcrumbs
        centrado={false}
        migas={[
          { nombre: producto.categoria.nombre, href: `/categoria/${producto.categoria.slug}` },
          { nombre: producto.nombre },
        ]}
      />

      <h1 className="mt-6 font-serif text-4xl font-normal leading-tight md:text-5xl">{producto.nombre}</h1>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className={`text-2xl ${producto.precioOferta ? "text-acento" : ""}`}>
          {formatCOP(producto.precioOferta ?? producto.precio)}
        </span>
        {producto.precioOferta && (
          <>
            <span className="text-lg text-gris line-through">{formatCOP(producto.precio)}</span>
            <span className="bg-acento px-2.5 py-1 text-[12px] font-medium uppercase tracking-[0.15em] text-white">
              -{descuento}%
            </span>
          </>
        )}
      </div>
      {producto.ofertaHasta && (
        <p className="mt-2 text-sm text-acento">Oferta válida hasta el {formatFecha(producto.ofertaHasta)}</p>
      )}

      <p className={`mt-4 text-[13px] uppercase tracking-[0.15em] ${producto.disponible ? "text-gris" : "text-tinta"}`}>
        {producto.disponible ? "● Disponible" : "Agotado temporalmente"}
      </p>

      {producto.descripcion && <p className="mt-8 leading-relaxed text-tinta/85">{producto.descripcion}</p>}

      <div className="mt-10 flex flex-col gap-3">
        {/* El carrito se activa en el paso 5 */}
        <button type="button" disabled className="boton boton-oscuro w-full cursor-not-allowed opacity-50" title="Muy pronto">
          Agregar al carrito
        </button>
        <a
          href={whatsappLink(`Hola, me interesa el producto "${producto.nombre}" (ref. ${producto.sku}).`)}
          target="_blank"
          rel="noopener noreferrer"
          className="boton boton-linea w-full"
        >
          <WhatsAppIcon width={18} height={18} />
          Consultar por WhatsApp
        </a>
      </div>

      <dl className="mt-12 border-t border-linea">
        {especificaciones.map(([nombre, valor]) => (
          <div key={nombre} className="flex justify-between gap-6 border-b border-linea py-4 text-sm">
            <dt className="text-gris">{nombre}</dt>
            <dd className="text-right">{valor}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

async function Relacionados({ producto }: { producto: ProductoDetalle }) {
  const { items } = await getProductos({ categoria: producto.categoria.slug, tamano: 5 });
  const relacionados = items.filter((p) => p.id !== producto.id).slice(0, 4);
  if (relacionados.length === 0) return null;

  return (
    <section aria-labelledby="relacionados" className="mx-auto max-w-7xl border-t border-linea px-5 py-20">
      <SectionTitle id="relacionados" eyebrow={producto.categoria.nombre} title="También te puede gustar" />
      <ul className="mt-14 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4 lg:gap-x-8">
        {relacionados.map((p) => (
          <li key={p.id}>
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Cargando() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-10 lg:grid-cols-2 lg:gap-16 lg:py-14" aria-hidden>
      <div className="aspect-[4/5] animate-pulse bg-niebla" />
      <div className="space-y-5 pt-10">
        <div className="h-4 w-1/3 animate-pulse bg-niebla" />
        <div className="h-12 w-3/4 animate-pulse bg-niebla" />
        <div className="h-6 w-1/4 animate-pulse bg-niebla" />
        <div className="h-24 animate-pulse bg-niebla" />
      </div>
    </div>
  );
}
