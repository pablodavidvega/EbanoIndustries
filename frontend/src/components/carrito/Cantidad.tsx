type Props = {
  valor: number;
  maximo: number;
  /** Nombre del producto, para los lectores de pantalla. */
  nombre: string;
  onCambiar: (cantidad: number) => void;
};

const estiloBoton = "grid w-11 place-items-center transition-colors hover:text-acento disabled:text-gris/40";

/** Selector de cantidad con botones − y +. */
export default function Cantidad({ valor, maximo, nombre, onCambiar }: Props) {
  return (
    <div role="group" aria-label={`Cantidad de ${nombre}`} className="inline-flex h-11 border border-linea">
      <button
        type="button"
        className={estiloBoton}
        aria-label="Quitar una unidad"
        disabled={valor <= 1}
        // Si el stock bajó, el primer clic lleva la cantidad a lo que hay disponible
        onClick={() => onCambiar(Math.max(1, Math.min(valor - 1, maximo)))}
      >
        −
      </button>
      <span aria-live="polite" className="grid min-w-8 place-items-center">{valor}</span>
      <button
        type="button"
        className={estiloBoton}
        aria-label="Agregar una unidad"
        disabled={valor >= maximo}
        onClick={() => onCambiar(valor + 1)}
      >
        +
      </button>
    </div>
  );
}
