import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { exigirUsuario } from "@/lib/sesion";
import PageHeader from "@/components/catalog/PageHeader";

export const metadata: Metadata = { title: "Administración", robots: { index: false } };

// Secciones que se construyen en el paso 6 (ver EI.md, hoja de ruta)
const secciones = [
  { nombre: "Productos", descripcion: "Crear y editar productos, y subir sus fotos" },
  { nombre: "Banners", descripcion: "Imágenes y textos del inicio" },
  { nombre: "Categorías", descripcion: "Organizar el menú de la tienda" },
  { nombre: "Ofertas", descripcion: "Precios especiales con fecha de inicio y fin" },
  { nombre: "Pedidos", descripcion: "Consultar pedidos y cambiar su estado" },
  { nombre: "Instalaciones", descripcion: "Agenda y técnico asignado" },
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
  const usuario = await exigirUsuario("/admin");
  // Un cliente ve "no encontrado". La protección real está en la API (/api/admin/**)
  if (usuario.rol !== "ADMIN") notFound();

  return (
    <ul className="grid gap-px border border-linea bg-linea sm:grid-cols-2 lg:grid-cols-3">
      {secciones.map((s) => (
        <li key={s.nombre} className="bg-white p-8">
          <h2 className="font-serif text-2xl">{s.nombre}</h2>
          <p className="mt-2 text-sm text-gris">{s.descripcion}</p>
          <p className="mt-4 text-xs uppercase tracking-[0.15em] text-acento">Próximamente</p>
        </li>
      ))}
    </ul>
  );
}
