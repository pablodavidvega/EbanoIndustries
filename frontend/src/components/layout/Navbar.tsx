"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { categories, site, whatsappLink } from "@/lib/site";
import { CartIcon, CloseIcon, MenuIcon, SearchIcon, UserIcon } from "@/components/icons";

const iconButton = "p-2 transition-colors duration-300 hover:text-acento";

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Bloquea el scroll de la página mientras el menú móvil está abierto
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
  }, [menuOpen]);

  function toggleSearch() {
    setSearchOpen((open) => {
      if (!open) requestAnimationFrame(() => searchInput.current?.focus());
      return !open;
    });
  }

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header
        className={`sticky top-0 z-40 bg-white transition-shadow duration-300 ${
          scrolled ? "shadow-fina" : ""
        }`}
      >
        {/* Barra superior: promociones + enlaces de servicio */}
        <div
          className={`grid bg-tinta text-[11px] tracking-[0.12em] text-white transition-[grid-template-rows] duration-500 ease-suave ${
            scrolled ? "grid-rows-[0fr]" : "grid-rows-[1fr]"
          }`}
        >
          <div className="overflow-hidden">
            <div className="mx-auto flex max-w-7xl items-center justify-center px-5 py-2 md:justify-between">
              <p className="uppercase">
                Envío e instalación incluidos<span className="hidden sm:inline"> · Paga seguro con PSE</span>
              </p>
              <ul className="hidden items-center gap-6 md:flex">
                <li><Link href="/rastreo" className="subrayado">Rastrear pedido</Link></li>
                <li>
                  <a href={whatsappLink("Hola, quiero asesoría para elegir mis muebles.")} target="_blank" rel="noopener noreferrer" className="subrayado">
                    Asesoría
                  </a>
                </li>
                <li><Link href="/cuenta" className="subrayado">Mi cuenta</Link></li>
              </ul>
            </div>
          </div>
        </div>

        {/* Logo centrado con iconos a los lados */}
        <div
          className={`mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-3 transition-[padding] duration-500 ease-suave md:px-5 ${
            scrolled ? "py-2" : "py-4 md:py-6"
          }`}
        >
          <div className="flex items-center">
            <button
              type="button"
              className={`${iconButton} lg:hidden`}
              aria-label="Abrir menú"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <MenuIcon />
            </button>
            <a
              href={`tel:${site.phone.replace(/\s/g, "")}`}
              className="hidden text-xs tracking-[0.12em] text-gris transition-colors hover:text-tinta lg:block"
            >
              {site.phone}
            </a>
          </div>

          <Link href="/" className="text-center leading-none" aria-label={`${site.name}, inicio`}>
            <span className="block font-serif text-3xl font-medium tracking-[0.08em] md:text-4xl">ÉBANO</span>
            <span className="mt-1 block text-[9px] font-medium uppercase tracking-[0.5em] text-gris">
              Industries
            </span>
          </Link>

          <nav aria-label="Accesos" className="flex items-center justify-end">
            <button
              type="button"
              className={iconButton}
              aria-label={searchOpen ? "Cerrar buscador" : "Buscar"}
              aria-expanded={searchOpen}
              onClick={toggleSearch}
            >
              {searchOpen ? <CloseIcon /> : <SearchIcon />}
            </button>
            <Link href="/ingresar" className={`${iconButton} hidden sm:block`} aria-label="Mi cuenta">
              <UserIcon />
            </Link>
            <Link href="/carrito" className={`${iconButton} relative`} aria-label="Carrito, 0 productos">
              <CartIcon />
              <span className="absolute right-0 top-0.5 grid h-4 min-w-4 place-items-center bg-acento px-1 text-[9px] font-medium text-white">
                0
              </span>
            </Link>
          </nav>
        </div>

        {/* Buscador desplegable */}
        <div
          className={`grid border-t border-linea transition-[grid-template-rows] duration-500 ease-suave ${
            searchOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr] border-transparent"
          }`}
        >
          <div className="overflow-hidden">
            <form action="/buscar" role="search" className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-5">
              <SearchIcon className="shrink-0 text-gris" />
              <label htmlFor="q" className="sr-only">Buscar productos</label>
              <input
                ref={searchInput}
                id="q"
                name="q"
                type="search"
                tabIndex={searchOpen ? 0 : -1}
                placeholder="¿Qué estás buscando? Sofás, comedores, camas…"
                className="w-full border-b border-linea bg-transparent py-2 font-serif text-xl outline-none transition-colors placeholder:text-gris/60 focus:border-tinta md:text-2xl"
              />
            </form>
          </div>
        </div>

        {/* Categorías: centradas en escritorio, carrusel horizontal en móvil */}
        <nav aria-label="Categorías" className="border-t border-linea">
          <ul className="carrusel mx-auto max-w-7xl gap-7 px-5 text-[11px] font-medium uppercase tracking-[0.2em] lg:justify-center lg:gap-10">
            {categories.map((category) => {
              const href = `/categoria/${category.slug}`;
              return (
                <li key={category.slug}>
                  <Link
                    href={href}
                    aria-current={pathname === href ? "page" : undefined}
                    className="subrayado inline-block py-3.5 transition-colors hover:text-acento"
                  >
                    {category.name}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link href="/ofertas" className="subrayado inline-block py-3.5 text-acento">
                Ofertas
              </Link>
            </li>
          </ul>
        </nav>
      </header>

      {/* Menú lateral móvil */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${menuOpen ? "visible" : "invisible"}`}
        inert={!menuOpen}
      >
        <button
          type="button"
          aria-label="Cerrar menú"
          tabIndex={-1}
          onClick={closeMenu}
          className={`absolute inset-0 bg-tinta/40 transition-opacity duration-300 ${menuOpen ? "opacity-100" : "opacity-0"}`}
        />
        <aside
          className={`absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-white transition-transform duration-500 ease-suave ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-linea px-5 py-4">
            <span className="font-serif text-2xl tracking-[0.08em]">ÉBANO</span>
            <button type="button" className={iconButton} aria-label="Cerrar menú" onClick={closeMenu}>
              <CloseIcon />
            </button>
          </div>
          <ul className="flex-1 overflow-y-auto px-5 py-2 text-sm uppercase tracking-[0.15em]">
            {[...categories.map((c) => ({ name: c.name, href: `/categoria/${c.slug}` })), { name: "Ofertas del mes", href: "/ofertas" }].map(
              (item) => (
                <li key={item.href} className="border-b border-linea">
                  <Link href={item.href} onClick={closeMenu} className="block py-4 transition-colors hover:text-acento">
                    {item.name}
                  </Link>
                </li>
              ),
            )}
          </ul>
          <ul className="space-y-3 border-t border-linea px-5 py-6 text-sm text-gris">
            <li><Link href="/rastreo" onClick={closeMenu}>Rastrear pedido</Link></li>
            <li><Link href="/ingresar" onClick={closeMenu}>Mi cuenta</Link></li>
            <li><a href={`tel:${site.phone.replace(/\s/g, "")}`}>Línea de atención {site.phone}</a></li>
          </ul>
        </aside>
      </div>
    </>
  );
}
