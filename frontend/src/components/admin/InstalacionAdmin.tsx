"use client";

import { useState, type FormEvent } from "react";
import { formatDia } from "@/lib/format";
import { ESTADOS_INSTALACION, type PedidoAdmin } from "@/lib/pedido";
import { useAccion } from "@/components/admin/useAccion";
import Campo, { Aviso, estiloCampo } from "@/components/ui/Campo";

const FRANJAS = ["8:00 a. m. – 12:00 m.", "1:00 p. m. – 5:00 p. m.", "Todo el día"];

/** Fecha de hoy en Colombia (AAAA-MM-DD). */
const hoy = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());

/** Agenda la instalación, asigna el técnico y registra el avance. */
export default function InstalacionAdmin({ datos }: { datos: PedidoAdmin }) {
  const { pedido, tecnico, siguientesInstalacion, sePuedeAgendar } = datos;
  const instalacion = pedido.instalacion!;
  const { enviando, mensaje, errores, ejecutar } = useAccion();
  const [editando, setEditando] = useState(instalacion.estado === "PENDIENTE" && sePuedeAgendar);
  const ruta = `/api/admin/pedidos/${pedido.codigo}/instalacion`;

  async function agendar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await ejecutar("PUT", ruta, Object.fromEntries(new FormData(event.currentTarget)))) setEditando(false);
  }

  return (
    <section aria-labelledby="titulo-agenda" className="border border-linea p-6 md:p-8">
      <h2 id="titulo-agenda" className="font-serif text-3xl">Agenda de instalación</h2>
      <p className="mt-2 text-gris">{ESTADOS_INSTALACION[instalacion.estado]}</p>
      {mensaje && <div className="mt-5"><Aviso tipo="error">{mensaje}</Aviso></div>}

      {editando ? (
        <form onSubmit={agendar} className="mt-6 space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <Campo id="fecha" etiqueta="Día" type="date" required min={hoy()} defaultValue={instalacion.fecha ?? ""} error={errores.fecha} />
            <div>
              <label htmlFor="franja" className="text-sm">Franja</label>
              <select id="franja" name="franja" required defaultValue={instalacion.franja ?? FRANJAS[0]} className={estiloCampo}>
                {/* Conserva una franja guardada que ya no esté en la lista */}
                {[...new Set([...FRANJAS, ...(instalacion.franja ? [instalacion.franja] : [])])].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
              {errores.franja && <p className="mt-1.5 text-sm text-red-700">{errores.franja}</p>}
            </div>
            <Campo id="tecnicoNombre" etiqueta="Técnico (opcional)" maxLength={120} defaultValue={tecnico?.nombre ?? ""} error={errores.tecnicoNombre} />
            <Campo id="tecnicoTelefono" etiqueta="Teléfono del técnico (opcional)" type="tel" defaultValue={tecnico?.telefono ?? ""} error={errores.tecnicoTelefono} />
          </div>
          <div>
            <label htmlFor="notas" className="text-sm">Notas internas (opcional)</label>
            <textarea id="notas" name="notas" rows={3} maxLength={1000} defaultValue={tecnico?.notas ?? ""} className={estiloCampo} />
            <p className="mt-1.5 text-sm text-gris">El cliente no ve estas notas ni los datos del técnico.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={enviando} className="boton boton-oscuro px-6 disabled:opacity-60">
              {enviando ? "Guardando…" : "Guardar agenda"}
            </button>
            {instalacion.estado !== "PENDIENTE" && (
              <button type="button" className="boton boton-linea px-6" onClick={() => setEditando(false)}>Volver</button>
            )}
          </div>
        </form>
      ) : (
        <>
          {instalacion.fecha && (
            <div className="mt-5 space-y-1 break-words">
              <p className="first-letter:uppercase">{formatDia(instalacion.fecha)}</p>
              <p className="text-sm text-gris">{instalacion.franja}</p>
              <p className="text-sm text-gris">
                Técnico: {[tecnico?.nombre, tecnico?.telefono].filter(Boolean).join(" · ") || "sin asignar"}
              </p>
              {tecnico?.notas && <p className="whitespace-pre-line text-sm text-gris">{tecnico.notas}</p>}
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {siguientesInstalacion.map((estado, i) => (
              <button
                key={estado}
                type="button"
                disabled={enviando}
                className={`boton px-6 disabled:opacity-60 ${i === 0 ? "boton-oscuro" : "boton-linea"}`}
                onClick={() => void ejecutar("POST", `${ruta}/estado`, { estado })}
              >
                {estado === "EN_CAMINO" ? "Técnico en camino" : "Marcar instalada"}
              </button>
            ))}
            {sePuedeAgendar && (
              <button type="button" className="boton boton-linea px-6" onClick={() => setEditando(true)}>
                Cambiar agenda
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
