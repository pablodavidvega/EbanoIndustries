import type { Metadata } from "next";
import Acceso from "@/components/cuenta/Acceso";

export const metadata: Metadata = { title: "Crear cuenta", robots: { index: false } };

export default function RegistroPage({ searchParams }: PageProps<"/registro">) {
  return (
    <Acceso
      modo="registro"
      titulo="Crear cuenta"
      descripcion="Guarda tus direcciones y compra más rápido."
      searchParams={searchParams}
    />
  );
}
