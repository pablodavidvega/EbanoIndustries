"use client";

import Link from "next/link";
import { useState } from "react";
import { agregarAlCarrito, MAX_PRODUCTOS, useAvisoCarrito, useCarrito } from "@/lib/carrito";
import Cantidad from "@/components/carrito/Cantidad";
import { Aviso } from "@/components/ui/Campo";

/** Cantidad y botón "Agregar al carrito" de la ficha de producto. */
export default function AgregarAlCarrito({ id, nombre, stock }: { id: number; nombre: string; stock: number }) {
  const carrito = useCarrito();
  const aviso = useAvisoCarrito();
  const [cantidad, setCantidad] = useState(1);
  const [resultado, setResultado] = useState<"agregado" | "lleno">();

  if (stock <= 0) {
    return (
      <button type="button" disabled className="boton boton-oscuro w-full cursor-not-allowed opacity-50">
        Agotado
      </button>
    );
  }

  const enCarrito = carrito?.find((item) => item.id === id)?.cantidad ?? 0;
  const restantes = Math.max(stock - enCarrito, 0);

  function agregar() {
    setResultado(agregarAlCarrito(id, cantidad, stock) ? "agregado" : "lleno");
    setCantidad(1);
  }

  return (
    <>
      <div className="flex gap-3">
        <Cantidad
          valor={Math.min(cantidad, Math.max(restantes, 1))}
          maximo={restantes}
          nombre={nombre}
          onCambiar={setCantidad}
        />
        <button
          type="button"
          onClick={agregar}
          disabled={carrito === null || restantes === 0}
          className="boton boton-oscuro h-11 flex-1 px-4 disabled:pointer-events-none disabled:opacity-50"
        >
          Agregar al carrito
        </button>
      </div>
      {aviso && <Aviso tipo="error">{aviso}</Aviso>}
      {!aviso && resultado === "agregado" && enCarrito > 0 && (
        <Aviso tipo="exito">
          Agregado al carrito. <Link href="/carrito" className="underline underline-offset-4">Ver carrito</Link>
        </Aviso>
      )}
      {resultado === "lleno" && (
        <Aviso tipo="error">Tu carrito ya tiene {MAX_PRODUCTOS} productos distintos, el máximo permitido.</Aviso>
      )}
      {carrito !== null && restantes === 0 && (
        <p className="text-sm text-gris">Ya tienes en el carrito todas las unidades disponibles ({stock}).</p>
      )}
    </>
  );
}
