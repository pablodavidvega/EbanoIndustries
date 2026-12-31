import type { Metadata } from "next";
import Carrito from "@/components/carrito/Carrito";
import PageHeader from "@/components/catalog/PageHeader";

export const metadata: Metadata = {
  title: "Carrito",
  robots: { index: false },
};

export default function CarritoPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24">
      <PageHeader titulo="Tu carrito" migas={[{ nombre: "Carrito" }]} />
      <Carrito />
    </div>
  );
}
