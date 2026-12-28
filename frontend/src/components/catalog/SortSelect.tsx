"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ORDENES, type Orden } from "@/lib/catalogo";

/** Selector de orden: actualiza ?orden= y vuelve a la página 1. */
export default function SortSelect({ value }: { value: Orden }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function onChange(orden: string) {
    const params = new URLSearchParams(searchParams);
    if (orden === "relevancia") params.delete("orden");
    else params.set("orden", orden);
    params.delete("pagina");
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <label className="flex items-center gap-3 text-[13px] uppercase tracking-[0.15em]">
      <span className="hidden text-gris sm:inline">Ordenar por</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="cursor-pointer border border-linea bg-white px-3 py-2 text-[13px] normal-case tracking-normal outline-none transition-colors hover:border-tinta focus:border-tinta"
      >
        {ORDENES.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.nombre}
          </option>
        ))}
      </select>
    </label>
  );
}
