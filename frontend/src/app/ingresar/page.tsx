import type { Metadata } from "next";
import Acceso from "@/components/cuenta/Acceso";

export const metadata: Metadata = { title: "Ingresar", robots: { index: false } };

export default function IngresarPage({ searchParams }: PageProps<"/ingresar">) {
  return (
    <Acceso
      modo="ingresar"
      titulo="Ingresar"
      descripcion="Consulta tus datos y tus direcciones de entrega."
      searchParams={searchParams}
    />
  );
}
