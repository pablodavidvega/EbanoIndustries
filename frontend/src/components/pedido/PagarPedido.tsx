"use client";

import { useState } from "react";
import { enviar } from "@/lib/enviar";
import { Aviso } from "@/components/ui/Campo";

/** Pide a la API el formulario firmado y lleva al checkout de Wompi. */
export default function PagarPedido({ codigo, texto = "Pagar con Wompi" }: { codigo: string; texto?: string }) {
  const [abriendo, setAbriendo] = useState(false);
  const [error, setError] = useState<string>();

  async function pagar() {
    setAbriendo(true);
    setError(undefined);
    const res = await enviar<{ url: string; campos: Record<string, string> }>(
      "POST",
      `/api/pedidos/${encodeURIComponent(codigo)}/pago`,
    );
    if (!res.ok) {
      setError(res.mensaje);
      setAbriendo(false);
      return;
    }
    const form = document.createElement("form");
    form.action = res.datos.url;
    form.method = "GET";
    for (const [nombre, valor] of Object.entries(res.datos.campos)) {
      const campo = document.createElement("input");
      campo.type = "hidden";
      campo.name = nombre;
      campo.value = valor;
      form.append(campo);
    }
    document.body.append(form);
    form.submit();
    form.remove();
    // Si vuelve con el botón Atrás, el navegador puede restaurar la página tal como quedó
    window.addEventListener("pageshow", () => setAbriendo(false), { once: true });
  }

  return (
    <div className="mt-6">
      <button type="button" disabled={abriendo} className="boton boton-oscuro px-6 disabled:opacity-60" onClick={pagar}>
        {abriendo ? "Abriendo Wompi…" : texto}
      </button>
      {error && <div className="mx-auto mt-4 max-w-md text-left"><Aviso tipo="error">{error}</Aviso></div>}
    </div>
  );
}
