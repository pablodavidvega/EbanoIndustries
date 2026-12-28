"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { categories, site } from "@/lib/site";
import { CartIcon, CloseIcon, MenuIcon, SearchIcon, TruckIcon, UserIcon } from "@/components/icons";

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Cierra el menú móvil al navegar
  const closeMenu = () => setMenuOpen(false);

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-500 ease-lujo ${
        scrolled ? "bg-marfil/90 shadow-header backdrop-blur-md" : "bg-marfil"
      }`}
    >
      {/* Barra de anuncios: se recoge al hacer scroll */}
      <div
        className={`grid bg-ebano text-center text-xs font-medium tracking-wide text-arena transition-[grid-template-rows] duration-500 ease-lujo ${
          scrolled ? "grid-rows-[0fr]" : "grid-rows-[1fr]"
        }`}
      >
        <div className="overflow-hidden">
          <p className="py-2">
            Envío e instalación en las principales ciudades
            <span className="mx-2 text-miel">◆</span>
            Paga seguro con PSE
          </p>
        </div>
      </div>

      <div
        className={`mx-auto flex max-w-7xl items-center gap-4 px-4 transition-[padding] duration-500 ease-lujo lg:gap-10 ${
          scrolled ? "py-2.5" : "py-4"
        }`}
      >
        <button
          type="button"
          className="rounded-full p-1.5 transition hover:bg-crema lg:hidden"
          aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>

        <Link href="/" className="group shrink-0 leading-none">
          <span className="font-display text-2xl font-bold tracking-tight text-ebano transition-colors duration-300 group-hover:text-nogal">
            Ébano
          </span>
          <span className="ml-1.5 text-[11px] font-semibold uppercase tracking-[0.3em] text-roble">
            Industries
          </span>
        </Link>

        <form action="/buscar" role="search" className="group relative hidden flex-1 md:block">
          <label htmlFor="q" className="sr-only">
            Buscar productos
          </label>
          <input
            id="q"
            name="q"
            type="search"
            placeholder="¿Qué mueble estás buscando?"
            className="w-full rounded-full border border-arena bg-white py-3 pl-6 pr-14 text-sm shadow-suave outline-none transition-all duration-500 ease-lujo placeholder:text-nogal/50 focus:border-miel focus:shadow-lujo"
          />
          <button
            type="submit"
            aria-label="Buscar"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-roble p-2 text-white shadow-boton transition-all duration-300 hover:scale-105 hover:bg-caoba"
          >
            <SearchIcon width={18} height={18} />
          </button>
        </form>

        <nav aria-label="Accesos rápidos" className="ml-auto flex items-center gap-5 text-sm font-medium md:ml-0">
          <Link href="/rastreo" className="subrayado hidden items-center gap-2 transition-colors hover:text-roble lg:flex">
            <TruckIcon width={20} height={20} />
            Rastrear pedido
          </Link>
          <Link href="/ingresar" className="subrayado flex items-center gap-2 transition-colors hover:text-roble">
            <UserIcon width={22} height={22} />
            <span className="hidden lg:inline">Ingresar</span>
          </Link>
          <Link
            href="/carrito"
            aria-label="Carrito"
            className="relative rounded-full p-1.5 transition-all duration-300 hover:bg-crema hover:text-roble"
          >
            <CartIcon width={24} height={24} />
            <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-roble text-[11px] font-bold text-white shadow-boton">
              0
            </span>
          </Link>
        </nav>
      </div>

      {/* Buscador en móvil */}
      <form action="/buscar" role="search" className="px-4 pb-3 md:hidden">
        <input
          name="q"
          type="search"
          aria-label="Buscar productos"
          placeholder="¿Qué mueble estás buscando?"
          className="w-full rounded-full border border-arena bg-white px-5 py-2.5 text-sm shadow-suave outline-none transition focus:border-miel"
        />
      </form>

      {/* Categorías */}
      <nav aria-label="Categorías" className="border-t border-arena/70">
        <div
          className={`grid transition-[grid-template-rows] duration-500 ease-lujo lg:grid-rows-[1fr] ${
            menuOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <ul className="mx-auto flex w-full max-w-7xl flex-col overflow-hidden px-4 text-sm font-medium lg:flex-row lg:items-center lg:gap-9">
            {categories.map((category) => {
              const href = `/categoria/${category.slug}`;
              return (
                <li key={category.slug}>
                  <Link
                    href={href}
                    aria-current={pathname === href ? "page" : undefined}
                    onClick={closeMenu}
                    className="subrayado inline-block py-3.5 transition-colors duration-300 hover:text-roble"
                  >
                    {category.name}
                  </Link>
                </li>
              );
            })}
            <li className="lg:ml-auto">
              <Link
                href="/ofertas"
                onClick={closeMenu}
                className="my-2 inline-flex items-center gap-2 rounded-full bg-crema px-4 py-1.5 font-semibold text-caoba ring-1 ring-arena transition-all duration-300 hover:bg-roble hover:text-white hover:shadow-boton"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-miel" />
                Ofertas del mes
              </Link>
            </li>
            <li className="lg:hidden">
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="block py-3.5 text-nogal">
                Línea de atención: {site.phone}
              </a>
            </li>
          </ul>
        </div>
      </nav>
    </header>
  );
}
