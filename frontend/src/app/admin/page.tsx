import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { exigirAdmin } from "@/lib/sesion";
import PageHeader from "@/components/catalog/PageHeader";

export const metadata: Metadata = { title: "Administración", robots: { index: false } };

// Sin href: secciones que faltan del paso 6 (ver EI.md, hoja de ruta)
const secciones: { nombre: string; descripcion: string; href?: string }[] = [
  { nombre: "Pedidos", descripcion: "Consultar pedidos y cambiar su estado", href: "/admin/pedidos" },
  { nombre: "Instalaciones", descripcion: "Agenda y técnico asignado", href: "/admin/instalaciones" },
  { nombre: "Productos", descripcion: "Crear y editar productos, y subir sus fotos" },
  { nombre: "Banners", descripcion: "Imágenes y textos del inicio" },
  { nombre: "Categorías", descripcion: "Organizar el menú de la tienda" },
  { nombre: "Ofertas", descripcion: "Precios especiales con fecha de inicio y fin" },
];

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-24">
      <PageHeader titulo="Administración" migas={[{ nombre: "Administración" }]} />
      <Suspense fallback={<div className="h-96 animate-pulse bg-niebla" />}>
        <Panel />
      </Suspense>
    </div>
  );
}

async function Panel() {
  await exigirAdmin("/admin");

  return (
    <ul className="grid gap-px border border-linea bg-linea sm:grid-cols-2 lg:grid-cols-3">
      {secciones.map((s) => (
        <li key={s.nombre} className="relative bg-white p-8 transition-colors has-[a:hover]:bg-niebla">
          <h2 className="font-serif text-2xl">
            {/* El enlace cubre toda la tarjeta */}
            {s.href ? <Link href={s.href} className="after:absolute after:inset-0">{s.nombre}</Link> : s.nombre}
          </h2>
          <p className="mt-2 text-sm text-gris">{s.descripcion}</p>
          {!s.href && <p className="mt-4 text-xs uppercase tracking-[0.15em] text-acento">Próximamente</p>}
        </li>
      ))}
    </ul>
  );
}
