import Link from "next/link";

type Miga = { nombre: string; href?: string };

/** Encabezado de página de catálogo: migas de pan + título serif centrado. */
export default function PageHeader({
  titulo,
  descripcion,
  migas = [],
}: {
  titulo: string;
  descripcion?: string | null;
  migas?: Miga[];
}) {
  return (
    <header className="py-12 text-center md:py-16">
      <Breadcrumbs migas={migas} />
      <h1 className="mt-5 font-serif text-5xl font-normal leading-tight max-[359px]:text-4xl md:text-6xl">{titulo}</h1>
      {descripcion && <p className="mx-auto mt-4 max-w-xl text-gris">{descripcion}</p>}
    </header>
  );
}

export function Breadcrumbs({ migas, centrado = true }: { migas: Miga[]; centrado?: boolean }) {
  const todas: Miga[] = [{ nombre: "Inicio", href: "/" }, ...migas];
  return (
    <nav aria-label="Ruta de navegación">
      <ol
        className={`flex flex-wrap items-center gap-2 text-[13px] uppercase tracking-[0.15em] text-gris ${
          centrado ? "justify-center" : ""
        }`}
      >
        {todas.map((miga, i) => (
          <li key={i} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {miga.href && i < todas.length - 1 ? (
              <Link href={miga.href} className="subrayado hover:text-tinta">
                {miga.nombre}
              </Link>
            ) : (
              <span aria-current="page" className="text-tinta">
                {miga.nombre}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
