"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { enviar } from "@/lib/enviar";
import type { Usuario } from "@/lib/usuario";
import Campo, { Aviso } from "@/components/ui/Campo";

/** Formulario de /ingresar y /registro. `volver` ya viene validado por leerVolver(). */
export default function AccesoForm({ modo, volver }: { modo: "ingresar" | "registro"; volver: string }) {
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string>();
  const [errores, setErrores] = useState<Record<string, string>>({});
  const registro = modo === "registro";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setEnviando(true);
    setMensaje(undefined);
    setErrores({});

    const credenciales = { email: form.get("email"), password: form.get("password") };
    const res = registro
      ? await enviar<Usuario>("POST", "/api/auth/registro", {
          ...credenciales,
          nombre: form.get("nombre"),
          aceptaDatos: form.get("aceptaDatos") === "on",
        })
      : await enviar<Usuario>("POST", "/api/auth/login", credenciales);

    if (res.ok) {
      // Carga completa a propósito: borra la contraseña de la memoria y actualiza el header
      window.location.assign(volver);
      return;
    }
    setMensaje(res.mensaje);
    setErrores(res.errores);
    setEnviando(false);
  }

  const otraRuta = `${registro ? "/ingresar" : "/registro"}${
    volver === "/cuenta" ? "" : `?volver=${encodeURIComponent(volver)}`
  }`;

  return (
    // method="post": si el JavaScript aún no carga, la contraseña no termina en la URL
    <form method="post" onSubmit={handleSubmit} className="mx-auto max-w-md space-y-6">
      {registro && (
        <Campo id="nombre" etiqueta="Nombre completo" autoComplete="name" required maxLength={120} error={errores.nombre} />
      )}
      <Campo id="email" etiqueta="Correo electrónico" type="email" autoComplete="email" required error={errores.email} />
      <Campo
        id="password"
        etiqueta="Contraseña"
        type="password"
        autoComplete={registro ? "new-password" : "current-password"}
        required
        minLength={registro ? 8 : undefined}
        maxLength={registro ? 64 : undefined}
        ayuda={registro ? "Mínimo 8 caracteres" : undefined}
        error={errores.password}
      />
      {registro && (
        <div>
          <label className="flex items-start gap-3 text-sm text-gris">
            <input type="checkbox" name="aceptaDatos" required className="mt-1 accent-tinta" />
            <span>
              Autorizo el tratamiento de mis datos según la{" "}
              <Link href="/privacidad" target="_blank" className="text-tinta underline underline-offset-4">
                política de tratamiento de datos
              </Link>
              .
            </span>
          </label>
          {errores.aceptaDatos && <p className="mt-1.5 text-sm text-red-700">{errores.aceptaDatos}</p>}
        </div>
      )}
      {mensaje && <Aviso tipo="error">{mensaje}</Aviso>}
      <button type="submit" disabled={enviando} className="boton boton-oscuro w-full disabled:opacity-60">
        {enviando ? "Un momento…" : registro ? "Crear cuenta" : "Ingresar"}
      </button>
      <p className="text-center text-sm text-gris">
        {registro ? "¿Ya tienes cuenta?" : "¿Aún no tienes cuenta?"}{" "}
        <Link href={otraRuta} className="text-tinta underline underline-offset-4">
          {registro ? "Ingresa" : "Regístrate"}
        </Link>
      </p>
    </form>
  );
}
