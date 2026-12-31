import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { exigirUsuario, getDirecciones } from "@/lib/sesion";
import PageHeader from "@/components/catalog/PageHeader";
import CerrarSesion from "@/components/cuenta/CerrarSesion";
import Direcciones from "@/components/cuenta/Direcciones";
import PerfilForm from "@/components/cuenta/PerfilForm";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

export default function CuentaPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-24">
      <PageHeader titulo="Mi cuenta" migas={[{ nombre: "Mi cuenta" }]} />
      <Suspense fallback={<div className="h-96 animate-pulse bg-niebla" />}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const usuario = await exigirUsuario("/cuenta");
  const direcciones = await getDirecciones();

  return (
    <>
      <div className="mb-12 flex flex-wrap items-center justify-between gap-4 border-y border-linea py-4 text-sm">
        <p className="text-gris">
          Sesión iniciada como <span className="text-tinta">{usuario.email}</span>
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/cuenta/pedidos" className="subrayado">Mis pedidos</Link>
          {usuario.rol === "ADMIN" && <Link href="/admin" className="subrayado">Panel de administración</Link>}
          <CerrarSesion />
        </div>
      </div>
      <div className="grid gap-16 md:grid-cols-2">
        <section aria-labelledby="titulo-perfil">
          <h2 id="titulo-perfil" className="mb-6 font-serif text-3xl">Mis datos</h2>
          <PerfilForm usuario={usuario} />
        </section>
        <section aria-labelledby="titulo-direcciones">
          <h2 id="titulo-direcciones" className="mb-6 font-serif text-3xl">Mis direcciones</h2>
          <Direcciones direcciones={direcciones} />
        </section>
      </div>
    </>
  );
}
