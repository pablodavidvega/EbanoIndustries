"use client";

import { useState } from "react";
import { enviar } from "@/lib/enviar";

export default function CerrarSesion() {
  const [estado, setEstado] = useState<"listo" | "enviando" | "error">("listo");

  async function cerrar() {
    setEstado("enviando");
    const res = await enviar("POST", "/api/auth/logout");
    // Carga completa a propósito: no quedan datos de la cuenta en la memoria del navegador
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (res.ok) window.location.assign("/");
    else setEstado("error");
  }

  return (
    <button type="button" onClick={cerrar} disabled={estado === "enviando"} className="subrayado">
      {estado === "error" ? "No se pudo cerrar, reintentar" : "Cerrar sesión"}
    </button>
  );
}
