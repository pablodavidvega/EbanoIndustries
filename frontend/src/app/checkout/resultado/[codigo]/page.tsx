import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { leerTexto } from "@/lib/catalogo";
import { exigirUsuario, getPedido } from "@/lib/sesion";
import ResultadoPago from "@/components/pedido/ResultadoPago";

export const metadata: Metadata = { title: "Resultado del pago", robots: { index: false } };

type Props = PageProps<"/checkout/resultado/[codigo]">;

/** Wompi regresa aquí y agrega ?id= con la transacción. */
export default function ResultadoPage({ params, searchParams }: Props) {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-10">
      <Suspense fallback={<div className="mt-16 h-96 animate-pulse bg-niebla" />}>
        <Contenido params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params, searchParams }: Props) {
  const { codigo } = await params;
  const id = leerTexto(await searchParams, "id");
  const ruta = `/checkout/resultado/${encodeURIComponent(codigo)}`;
  await exigirUsuario(id ? `${ruta}?id=${encodeURIComponent(id)}` : ruta);
  const pedido = await getPedido(codigo);
  if (!pedido) notFound();
  return <ResultadoPago inicial={pedido} transaccionId={id} />;
}
