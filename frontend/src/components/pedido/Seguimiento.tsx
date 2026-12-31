import { formatDia, formatFechaHora } from "@/lib/format";
import { ESTADOS_INSTALACION, ESTADOS_PEDIDO, type Paso, type Rastreo } from "@/lib/pedido";

/** Líneas de tiempo del pedido y de su instalación. Se usa en la cuenta y en /rastreo. */
export default function Seguimiento({ pedido }: { pedido: Pick<Rastreo, "estado" | "historial" | "instalacion"> }) {
  const { instalacion } = pedido;
  return (
    <>
      <section aria-labelledby="titulo-seguimiento">
        <h2 id="titulo-seguimiento" className="mb-5 font-serif text-3xl">Seguimiento</h2>
        <Linea nombres={ESTADOS_PEDIDO} cancelado="CANCELADO" estado={pedido.estado} historial={pedido.historial} />
      </section>
      {instalacion && (
        <section aria-labelledby="titulo-instalacion">
          <h2 id="titulo-instalacion" className="mb-5 font-serif text-3xl">Instalación</h2>
          {instalacion.fecha && instalacion.estado !== "CANCELADA" && (
            <p className="mb-5">
              <span className="inline-block first-letter:uppercase">{formatDia(instalacion.fecha)}</span>
              {instalacion.franja && <span className="block text-sm text-gris">{instalacion.franja}</span>}
            </p>
          )}
          <Linea
            nombres={ESTADOS_INSTALACION}
            cancelado="CANCELADA"
            estado={instalacion.estado}
            historial={instalacion.historial}
          />
        </section>
      )}
    </>
  );
}

/** Pasos cumplidos con su fecha y, si no se canceló, los que faltan. `nombres` está en orden. */
function Linea<E extends string>({
  nombres,
  cancelado,
  estado,
  historial,
}: {
  nombres: Record<E, string>;
  cancelado: E;
  estado: E;
  historial: Paso<E>[];
}) {
  const orden = (Object.keys(nombres) as E[]).filter((e) => e !== cancelado);
  const faltan = estado === cancelado ? [] : orden.slice(orden.indexOf(estado) + 1);

  return (
    <ol>
      {historial.map((paso, i) => {
        const actual = i === historial.length - 1;
        return (
          <Punto key={i} actual={actual} ultimo={actual && faltan.length === 0} cumplido>
            <p className={actual ? "font-medium" : ""}>{nombres[paso.estado]}</p>
            <p className="text-sm text-gris">{formatFechaHora(paso.fecha)}</p>
            {paso.nota && <p className="text-sm text-gris">{paso.nota}</p>}
          </Punto>
        );
      })}
      {faltan.map((e, i) => (
        <Punto key={e} ultimo={i === faltan.length - 1}>
          <p className="text-gris">
            {nombres[e]}
            <span className="sr-only"> (pendiente)</span>
          </p>
        </Punto>
      ))}
    </ol>
  );
}

function Punto({
  cumplido = false,
  actual = false,
  ultimo,
  children,
}: {
  cumplido?: boolean;
  actual?: boolean;
  ultimo: boolean;
  children: React.ReactNode;
}) {
  return (
    <li aria-current={actual ? "step" : undefined} className="relative pb-6 pl-7 last:pb-0">
      {!ultimo && <span aria-hidden className="absolute bottom-0 left-[4px] top-3 w-px bg-linea" />}
      <span
        aria-hidden
        className={`absolute left-0 top-2 size-[9px] border ${
          actual ? "border-acento bg-acento" : cumplido ? "border-tinta bg-tinta" : "border-gris/50 bg-white"
        }`}
      />
      {children}
    </li>
  );
}
