"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { enviar } from "@/lib/enviar";
import type { Usuario } from "@/lib/usuario";
import Campo, { Aviso } from "@/components/ui/Campo";

export default function PerfilForm({ usuario }: { usuario: Usuario }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: "error" | "exito"; texto: string }>();
  const [errores, setErrores] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const datos = Object.fromEntries(new FormData(event.currentTarget));
    setEnviando(true);
    setAviso(undefined);
    const res = await enviar<Usuario>("PUT", "/api/cuenta/perfil", datos);
    setEnviando(false);
    setErrores(res.ok ? {} : res.errores);
    setAviso(res.ok ? { tipo: "exito", texto: "Guardamos tus datos." } : { tipo: "error", texto: res.mensaje });
    if (res.ok) router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Campo id="nombre" etiqueta="Nombre completo" autoComplete="name" required maxLength={120} defaultValue={usuario.nombre} error={errores.nombre} />
      <Campo id="telefono" etiqueta="Teléfono" type="tel" autoComplete="tel" defaultValue={usuario.telefono ?? ""} error={errores.telefono} />
      <Campo id="documento" etiqueta="Cédula o NIT" defaultValue={usuario.documento ?? ""} ayuda="Lo pide PSE al momento de pagar" error={errores.documento} />
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      <button type="submit" disabled={enviando} className="boton boton-oscuro disabled:opacity-60">
        {enviando ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}
