"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CategoriaRef } from "@/lib/catalogo";

type Props = { categorias: CategoriaRef[]; activePath?: string };

/** Enlaces del menú de categorías (escritorio y carrusel móvil). */
export function CategoryLinks({ categorias, activePath }: Props) {
  const items = [
    ...categorias.map((c) => ({ nombre: c.nombre, href: `/categoria/${c.slug}`, destacado: false })),
    { nombre: "Ofertas", href: "/ofertas", destacado: true },
  ];

  return (
    <>
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={activePath === item.href ? "page" : undefined}
            className={`subrayado inline-block py-3.5 transition-colors hover:text-acento ${
              item.destacado ? "text-acento" : ""
            }`}
          >
            {item.nombre}
          </Link>
        </li>
      ))}
    </>
  );
}

/**
 * Igual que CategoryLinks pero marca la categoría actual.
 * usePathname() depende de la URL, por eso va dentro de <Suspense> (ver Navbar).
 */
export function ActiveCategoryLinks({ categorias }: Props) {
  const pathname = usePathname();
  return <CategoryLinks categorias={categorias} activePath={pathname} />;
}
