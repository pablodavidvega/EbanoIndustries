"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { enviar } from "@/lib/enviar";
import { departamentos, type Direccion } from "@/lib/usuario";
import Campo, { Aviso, estiloCampo } from "@/components/ui/Campo";

/** Lista de direcciones con un formulario para agregar o editar. */
export default function Direcciones({ direcciones }: { direcciones: Direccion[] }) {
  const router = useRouter();
  // undefined = formulario cerrado, null = dirección nueva
  const [editando, setEditando] = useState<Direccion | null>();
  const [porEliminar, setPorEliminar] = useState<number>();
  const [error, setError] = useState<string>();

  async function eliminar(id: number) {
    setError(undefined);
    const res = await enviar("DELETE", `/api/cuenta/direcciones/${id}`);
    setPorEliminar(undefined);
    if (res.ok) router.refresh();
    else setError(res.mensaje);
  }

  if (editando !== undefined) {
    return (
      <DireccionForm
        direccion={editando}
        onCancelar={() => setEditando(undefined)}
        onGuardado={() => {
          setEditando(undefined);
          router.refresh();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {error && <Aviso tipo="error">{error}</Aviso>}
      {direcciones.length === 0 && <p className="text-gris">Aún no tienes direcciones guardadas.</p>}
      <ul className="space-y-4">
        {direcciones.map((d) => (
          <li key={d.id} className="border border-linea p-5">
            {d.principal && <p className="mb-2 text-xs uppercase tracking-[0.15em] text-acento">Principal</p>}
            <p>{d.direccion}</p>
            {d.detalle && <p className="text-sm text-gris">{d.detalle}</p>}
            <p className="text-sm text-gris">{d.ciudad}, {d.departamento}</p>
            {d.telefono && <p className="text-sm text-gris">{d.telefono}</p>}
            <div className="mt-4 flex gap-6 text-sm">
              {porEliminar === d.id ? (
                <>
                  <button type="button" className="subrayado text-red-700" onClick={() => eliminar(d.id)}>Sí, eliminar</button>
                  <button type="button" className="subrayado" onClick={() => setPorEliminar(undefined)}>Cancelar</button>
                </>
              ) : (
                <>
                  <button type="button" className="subrayado" onClick={() => setEditando(d)}>Editar</button>
                  <button type="button" className="subrayado" onClick={() => setPorEliminar(d.id)}>Eliminar</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="boton boton-linea" onClick={() => setEditando(null)}>Agregar dirección</button>
    </div>
  );
}

/** Agregar (direccion = null) o editar una dirección. También se usa en el checkout. */
export function DireccionForm({
  direccion,
  onCancelar,
  onGuardado,
}: {
  direccion: Direccion | null;
  /** Sin onCancelar no se muestra el botón. */
  onCancelar?: () => void;
  onGuardado: (guardada: Direccion) => void;
}) {
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string>();
  const [errores, setErrores] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const datos = { ...Object.fromEntries(form), principal: form.get("principal") === "on" };
    setEnviando(true);
    const res = direccion
      ? await enviar<Direccion>("PUT", `/api/cuenta/direcciones/${direccion.id}`, datos)
      : await enviar<Direccion>("POST", "/api/cuenta/direcciones", datos);
    if (res.ok) return onGuardado(res.datos);
    setMensaje(res.mensaje);
    setErrores(res.errores);
    setEnviando(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="departamento" className="text-sm">Departamento</label>
        <select id="departamento" name="departamento" required defaultValue={direccion?.departamento ?? ""} className={estiloCampo}>
          <option value="" disabled>Elige una opción</option>
          {departamentos.map((d) => <option key={d}>{d}</option>)}
        </select>
        {errores.departamento && <p className="mt-1.5 text-sm text-red-700">{errores.departamento}</p>}
      </div>
      <Campo id="ciudad" etiqueta="Ciudad o municipio" required maxLength={80} defaultValue={direccion?.ciudad} error={errores.ciudad} />
      <Campo id="direccion" etiqueta="Dirección" autoComplete="street-address" required maxLength={200} defaultValue={direccion?.direccion} error={errores.direccion} />
      <Campo id="detalle" etiqueta="Apartamento, torre o barrio (opcional)" maxLength={200} defaultValue={direccion?.detalle ?? ""} error={errores.detalle} />
      <Campo id="telefono-direccion" name="telefono" etiqueta="Teléfono de contacto (opcional)" type="tel" defaultValue={direccion?.telefono ?? ""} error={errores.telefono} />
      {!direccion?.principal && (
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="principal" className="accent-tinta" />
          Usar como dirección principal
        </label>
      )}
      {mensaje && <Aviso tipo="error">{mensaje}</Aviso>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={enviando} className="boton boton-oscuro disabled:opacity-60">
          {enviando ? "Guardando…" : "Guardar"}
        </button>
        {onCancelar && <button type="button" className="boton boton-linea" onClick={onCancelar}>Cancelar</button>}
      </div>
    </form>
  );
}
