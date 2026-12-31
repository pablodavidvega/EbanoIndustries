"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { enviar } from "@/lib/enviar";
import { Aviso } from "@/components/ui/Campo";

/** Cancela un pedido sin pagar. Pide confirmación antes. */
export default function CancelarPedido({ codigo }: { codigo: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState<"inicio" | "confirmar" | "enviando">("inicio");
  const [error, setError] = useState<string>();

  async function cancelar() {
    setEstado("enviando");
    const res = await enviar("POST", `/api/pedidos/${encodeURIComponent(codigo)}/cancelar`);
    if (!res.ok) {
      setError(res.mensaje);
      setEstado("inicio");
    }
    router.refresh();
  }

  return (
    <div className="mt-4 text-sm">
      {estado === "inicio" ? (
        <button type="button" className="subrayado py-2 text-gris" onClick={() => setEstado("confirmar")}>
          Cancelar pedido
        </button>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
          <span>¿Cancelar este pedido?</span>
          <button type="button" className="subrayado py-2 text-red-700" disabled={estado === "enviando"} onClick={cancelar}>
            {estado === "enviando" ? "Cancelando…" : "Sí, cancelar"}
          </button>
          <button type="button" className="subrayado py-2" disabled={estado === "enviando"} onClick={() => setEstado("inicio")}>
            No
          </button>
        </div>
      )}
      {error && <div className="mx-auto mt-3 max-w-md"><Aviso tipo="error">{error}</Aviso></div>}
    </div>
  );
}
