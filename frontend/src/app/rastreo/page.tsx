import type { Metadata } from "next";
import PageHeader from "@/components/catalog/PageHeader";
import RastreoForm from "@/components/pedido/RastreoForm";

export const metadata: Metadata = {
  title: "Rastrear pedido",
  description: "Consulta el estado de tu pedido y de la instalación.",
};

export default function RastreoPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-24">
      <PageHeader
        titulo="Rastrear pedido"
        descripcion="Escribe el código de tu pedido y el correo con el que compraste."
        migas={[{ nombre: "Rastrear pedido" }]}
      />
      <RastreoForm />
    </div>
  );
}
