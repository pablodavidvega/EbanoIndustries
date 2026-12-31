import type { Metadata } from "next";
import { Suspense } from "react";
import { exigirUsuario, getDirecciones } from "@/lib/sesion";
import PageHeader from "@/components/catalog/PageHeader";
import Checkout from "@/components/pedido/Checkout";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24">
      <PageHeader titulo="Finalizar compra" migas={[{ nombre: "Carrito", href: "/carrito" }, { nombre: "Compra" }]} />
      <Suspense fallback={<div className="h-96 animate-pulse bg-niebla" />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const usuario = await exigirUsuario("/checkout");
  return <Checkout usuario={usuario} direcciones={await getDirecciones()} />;
}
