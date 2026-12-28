import Link from "next/link";

type Props = {
  pathname: string;
  /** Parámetros actuales (sin "pagina"). */
  params: Record<string, string>;
  pagina: number;
  totalPaginas: number;
};

function href(pathname: string, params: Record<string, string>, pagina: number) {
  const sp = new URLSearchParams(params);
  if (pagina > 1) sp.set("pagina", String(pagina));
  const query = sp.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/** Números visibles: primera, última y dos alrededor de la actual. */
function paginasVisibles(actual: number, total: number): (number | "…")[] {
  const set = new Set([1, total, actual - 1, actual, actual + 1].filter((n) => n >= 1 && n <= total));
  const ordenadas = [...set].sort((a, b) => a - b);
  const resultado: (number | "…")[] = [];
  ordenadas.forEach((n, i) => {
    if (i > 0 && n - ordenadas[i - 1] > 1) resultado.push("…");
    resultado.push(n);
  });
  return resultado;
}

const celda = "grid h-11 min-w-11 place-items-center border px-3 text-sm transition-colors";

export default function Pagination({ pathname, params, pagina, totalPaginas }: Props) {
  if (totalPaginas <= 1) return null;

  return (
    <nav aria-label="Paginación" className="mt-16 flex flex-wrap items-center justify-center gap-2">
      {pagina > 1 && (
        <Link href={href(pathname, params, pagina - 1)} className={`${celda} border-linea hover:border-tinta`}>
          Anterior
        </Link>
      )}
      {paginasVisibles(pagina, totalPaginas).map((n, i) =>
        n === "…" ? (
          <span key={`e${i}`} className="px-2 text-gris">…</span>
        ) : (
          <Link
            key={n}
            href={href(pathname, params, n)}
            aria-current={n === pagina ? "page" : undefined}
            className={`${celda} ${n === pagina ? "border-tinta bg-tinta text-white" : "border-linea hover:border-tinta"}`}
          >
            {n}
          </Link>
        ),
      )}
      {pagina < totalPaginas && (
        <Link href={href(pathname, params, pagina + 1)} className={`${celda} border-linea hover:border-tinta`}>
          Siguiente
        </Link>
      )}
    </nav>
  );
}
