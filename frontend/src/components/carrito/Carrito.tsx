"use client";

import Link from "next/link";
import { cambiarCantidad, quitarDelCarrito, useAvisoCarrito } from "@/lib/carrito";
import type { ProductoResumen } from "@/lib/catalogo";
import { formatCOP } from "@/lib/format";
import { precioFinal, useLineasCarrito } from "@/components/carrito/useLineasCarrito";
import Cantidad from "@/components/carrito/Cantidad";
import ProductImage from "@/components/product/ProductImage";
import { Aviso } from "@/components/ui/Campo";

/** Contenido de /carrito. Los precios y el stock se leen de la API cada vez que se abre. */
export default function Carrito() {
  const carrito = useLineasCarrito();
  const aviso = useAvisoCarrito();

  if (carrito.estado === "cargando") return <CarritoCargando />;

  if (carrito.estado === "vacio") {
    return (
      <div className="border-t border-linea py-24 text-center">
        <p className="font-serif text-3xl">Tu carrito está vacío</p>
        <p className="mt-3 text-gris">Explora nuestras categorías y encuentra la pieza ideal.</p>
        <Link href="/" className="boton boton-linea mt-8">Ver muebles</Link>
      </div>
    );
  }

  if (carrito.estado === "error") {
    return (
      <div className="mx-auto max-w-xl space-y-6 text-center">
        <Aviso tipo="error">{carrito.mensaje}</Aviso>
        <button type="button" className="boton boton-linea" onClick={carrito.reintentar}>Reintentar</button>
      </div>
    );
  }

  const { lineas, retirados, unidades, subtotal, comprable } = carrito;

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-16">
      <div>
        {aviso && (
          <div className="mb-6">
            <Aviso tipo="error">{aviso}</Aviso>
          </div>
        )}
        {retirados.length > 0 && (
          <div className="mb-6">
            <Aviso tipo="error">
              {retirados.length === 1
                ? "Un producto de tu carrito ya no está disponible. "
                : `${retirados.length} productos de tu carrito ya no están disponibles. `}
              <button type="button" className="underline underline-offset-4" onClick={() => quitarDelCarrito(...retirados)}>
                Quitar
              </button>
            </Aviso>
          </div>
        )}
        <ul className="border-t border-linea">
          {lineas.map(({ producto, cantidad }) => (
            <Linea key={producto.id} producto={producto} cantidad={cantidad} />
          ))}
        </ul>
      </div>

      <section aria-labelledby="resumen" className="h-fit bg-niebla p-7 lg:sticky lg:top-44">
        <h2 id="resumen" className="font-serif text-3xl">Resumen</h2>
        <dl className="mt-6 flex items-baseline justify-between gap-4 border-t border-linea pt-5">
          <dt className="text-sm text-gris">Subtotal ({unidades} {unidades === 1 ? "producto" : "productos"})</dt>
          <dd className="text-xl" aria-live="polite">{formatCOP(subtotal)}</dd>
        </dl>
        <p className="mt-3 text-sm text-gris">Envío e instalación incluidos.</p>
        {comprable ? (
          <Link href="/checkout" className="boton boton-oscuro mt-7 w-full px-4">Continuar compra</Link>
        ) : (
          <>
            <button type="button" disabled className="boton boton-oscuro mt-7 w-full cursor-not-allowed px-4 opacity-50">
              Continuar compra
            </button>
            <p className="mt-3 text-sm text-red-700">Ajusta o elimina los productos marcados para continuar.</p>
          </>
        )}
        <p className="mt-5 text-center text-sm">
          <Link href="/" className="subrayado">Seguir comprando</Link>
        </p>
      </section>
    </div>
  );
}

function Linea({ producto, cantidad }: { producto: ProductoResumen; cantidad: number }) {
  const { id, slug, nombre, stock } = producto;
  const agotado = stock <= 0;

  return (
    <li className="grid grid-cols-[6rem_1fr] gap-5 border-b border-linea py-6 md:grid-cols-[8rem_1fr] md:gap-7">
      <Link href={`/producto/${slug}`} tabIndex={-1} aria-hidden className="relative aspect-[4/5] self-start overflow-hidden bg-niebla">
        <ProductImage imagen={producto.imagen} sizes="8rem" />
      </Link>

      <div className="flex min-w-0 flex-col">
        <div className="flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-6">
          <h2 className="font-serif text-2xl leading-snug">
            <Link href={`/producto/${slug}`} className="transition-colors hover:text-acento">{nombre}</Link>
          </h2>
          {!agotado && <p className="shrink-0">{formatCOP(precioFinal(producto) * cantidad)}</p>}
        </div>

        <p className="mt-1 text-sm text-gris">
          {formatCOP(precioFinal(producto))} c/u
          {producto.precioOferta && <span className="ml-2 line-through">{formatCOP(producto.precio)}</span>}
        </p>

        {agotado ? (
          <p className="mt-2 text-sm text-red-700">Agotado. Elimínalo para continuar.</p>
        ) : (
          cantidad > stock && (
            <p className="mt-2 text-sm text-red-700">
              {stock === 1 ? "Solo queda 1 unidad." : `Solo quedan ${stock} unidades.`} Reduce la cantidad para continuar.
            </p>
          )
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-4">
          {!agotado && (
            <Cantidad valor={cantidad} maximo={stock} nombre={nombre} onCambiar={(n) => cambiarCantidad(id, n)} />
          )}
          <button type="button" className="subrayado text-sm text-gris" aria-label={`Eliminar ${nombre}`} onClick={() => quitarDelCarrito(id)}>
            Eliminar
          </button>
        </div>
      </div>
    </li>
  );
}

function CarritoCargando() {
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-16" aria-hidden>
      <div className="space-y-6 border-t border-linea pt-6">
        <div className="h-40 animate-pulse bg-niebla" />
        <div className="h-40 animate-pulse bg-niebla" />
      </div>
      <div className="h-64 animate-pulse bg-niebla" />
    </div>
  );
}
