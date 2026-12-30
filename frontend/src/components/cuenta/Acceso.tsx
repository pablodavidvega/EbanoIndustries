import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getUsuario } from "@/lib/sesion";
import { leerVolver } from "@/lib/usuario";
import PageHeader from "@/components/catalog/PageHeader";
import AccesoForm from "@/components/cuenta/AccesoForm";

type Props = {
  modo: "ingresar" | "registro";
  titulo: string;
  descripcion: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Contenido común de /ingresar y /registro. */
export default function Acceso({ modo, titulo, descripcion, searchParams }: Props) {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24">
      <PageHeader titulo={titulo} descripcion={descripcion} migas={[{ nombre: titulo }]} />
      <Suspense fallback={<div className="mx-auto h-80 max-w-md animate-pulse bg-niebla" />}>
        <Formulario modo={modo} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Formulario({ modo, searchParams }: Pick<Props, "modo" | "searchParams">) {
  const volver = leerVolver((await searchParams).volver);
  if (await getUsuario()) redirect(volver);
  return <AccesoForm modo={modo} volver={volver} />;
}
