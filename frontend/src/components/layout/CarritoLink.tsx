"use client";

import Link from "next/link";
import { contarUnidades, useCarrito } from "@/lib/carrito";
import { CartIcon } from "@/components/icons";

/** Ícono del carrito en el header, con el total de unidades. */
export default function CarritoLink() {
  const unidades = contarUnidades(useCarrito() ?? []);

  return (
    <Link
      href="/carrito"
      className="relative p-2 transition-colors duration-300 hover:text-acento"
      aria-label={`Carrito, ${unidades} ${unidades === 1 ? "producto" : "productos"}`}
    >
      <CartIcon />
      {unidades > 0 && (
        <span className="absolute right-0 top-0.5 grid h-4 min-w-4 place-items-center bg-acento px-1 text-[10px] font-medium text-white">
          {unidades > 99 ? "99+" : unidades}
        </span>
      )}
    </Link>
  );
}
