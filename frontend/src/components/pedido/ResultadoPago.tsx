"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { enviar } from "@/lib/enviar";
import { formatCOP } from "@/lib/format";
import type { Pedido } from "@/lib/pedido";
import PagarPedido from "@/components/pedido/PagarPedido";

const CADA_MS = 4000;
const INTENTOS = 20;

type Resultado = { titulo: string; texto: string; reintentar?: boolean };

function leerResultado(pedido: Pedido, esperando: boolean): Resultado {
  if (pedido.estado === "CANCELADO") {
    return pedido.pago === "APROBADO"
      ? { titulo: "Te devolveremos el dinero", texto: "Recibimos tu pago, pero el pedido ya estaba cancelado. Te contactaremos para hacer la devolución." }
      : { titulo: "Pedido cancelado", texto: "Este pedido se canceló y no registra un pago aprobado." };
  }
  if (pedido.estado !== "PENDIENTE_PAGO") {
    return { titulo: "¡Gracias por tu compra!", texto: "Recibimos tu pago. Ya puedes seguir el avance de tu pedido." };
  }
  if (pedido.pago === "APROBADO") {
    return { titulo: "Estamos revisando tu pago", texto: "Recibimos un pago que debemos revisar. No pagues de nuevo: te contactaremos." };
  }
  if (pedido.pago === "RECHAZADO" || pedido.pago === "ERROR" || pedido.pago === "ANULADO") {
    return { titulo: "El pago no se completó", texto: "El banco no aprobó el pago. Tus productos siguen reservados y puedes intentarlo de nuevo.", reintentar: true };
  }
  return esperando
    ? { titulo: "Confirmando tu pago", texto: "Estamos esperando la respuesta del banco. Puede tardar unos minutos." }
    : { titulo: "Pago por confirmar", texto: "El banco todavía no responde. Si ya pagaste, no pagues de nuevo: el pedido se actualizará solo." };
}

/** Pregunta por el resultado hasta que haya respuesta. El navegador nunca decide si el pago se aprobó. */
export default function ResultadoPago({ inicial, transaccionId }: { inicial: Pedido; transaccionId?: string }) {
  const [pedido, setPedido] = useState(inicial);
  const [esperando, setEsperando] = useState(true);
  const { codigo } = inicial;
  const abierto = pedido.estado === "PENDIENTE_PAGO";

  useEffect(() => {
    if (!abierto) return;
    let activo = true;
    let temporizador: ReturnType<typeof setTimeout>;
    const ruta = `/api/pedidos/${encodeURIComponent(codigo)}`;

    async function consultar(intento: number) {
      const res = transaccionId
        ? await enviar<Pedido>("POST", `${ruta}/pago/verificar`, { transaccionId })
        : await enviar<Pedido>("GET", ruta);
      if (!activo) return;
      if (res.ok) setPedido(res.datos);
      if (intento < INTENTOS) temporizador = setTimeout(() => void consultar(intento + 1), CADA_MS);
      else setEsperando(false);
    }

    void consultar(1);
    return () => {
      activo = false;
      clearTimeout(temporizador);
    };
  }, [abierto, codigo, transaccionId]);

  const { titulo, texto, reintentar } = leerResultado(pedido, esperando);

  return (
    <div className="mx-auto max-w-2xl py-20 text-center md:py-28">
      <div role="status">
        <h1 className="font-serif text-4xl leading-tight md:text-5xl">{titulo}</h1>
        <p className="mx-auto mt-5 max-w-lg text-gris">{texto}</p>
      </div>
      <p className="mt-8 border-y border-linea py-5">
        Pedido {pedido.codigo} · {formatCOP(pedido.total)}
      </p>
      {reintentar && <PagarPedido codigo={codigo} texto="Intentar de nuevo" />}
      <p className="mt-8">
        <Link href={`/cuenta/pedidos/${codigo}`} className="subrayado py-2">Ver mi pedido</Link>
      </p>
    </div>
  );
}
