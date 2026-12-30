import type { InputHTMLAttributes } from "react";

export const estiloCampo =
  "mt-2 w-full border border-linea bg-white px-4 py-3 outline-none transition-colors focus:border-tinta aria-invalid:border-red-700";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  etiqueta: string;
  error?: string;
  ayuda?: string;
};

/** Campo de formulario: etiqueta, entrada y mensaje de error o de ayuda. */
export default function Campo({ id, etiqueta, error, ayuda, ...input }: Props) {
  const nota = error ?? ayuda;
  return (
    <div>
      <label htmlFor={id} className="text-sm">{etiqueta}</label>
      <input
        id={id}
        name={id}
        className={estiloCampo}
        aria-invalid={error ? true : undefined}
        aria-describedby={nota ? `${id}-nota` : undefined}
        {...input}
      />
      {nota && (
        <p id={`${id}-nota`} className={`mt-1.5 text-sm ${error ? "text-red-700" : "text-gris"}`}>{nota}</p>
      )}
    </div>
  );
}

/** Mensaje general del formulario (error o confirmación). Lo anuncian los lectores de pantalla. */
export function Aviso({ tipo, children }: { tipo: "error" | "exito"; children: React.ReactNode }) {
  return (
    <p
      role={tipo === "error" ? "alert" : "status"}
      className={`border-l-2 px-4 py-3 text-sm ${
        tipo === "error" ? "border-red-700 bg-red-50 text-red-800" : "border-acento bg-acento-claro"
      }`}
    >
      {children}
    </p>
  );
}
