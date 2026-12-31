"use client";

import { useEffect } from "react";
import { iniciarCarrito } from "@/lib/carrito";

/** Le dice al carrito quién es el usuario (null = visitante). No muestra nada. */
export default function IniciarCarrito({ usuarioId }: { usuarioId: number | null }) {
  useEffect(() => {
    void iniciarCarrito(usuarioId);
  }, [usuarioId]);
  return null;
}
