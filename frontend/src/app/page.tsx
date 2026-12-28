import Link from "next/link";
import { categories } from "@/lib/site";
import { demoProducts } from "@/lib/demo";
import ProductCard from "@/components/product/ProductCard";
import { TruckIcon } from "@/components/icons";

const benefits = [
  { title: "Instalación profesional", text: "Nuestro equipo arma e instala tus muebles en casa." },
  { title: "Pago seguro con PSE", text: "Paga directo desde tu banco, sin complicaciones." },
  { title: "Rastreo en tiempo real", text: "Sigue tu pedido y la instalación paso a paso." },
];

// Página de inicio. Las secciones usan datos de demostración hasta el paso 3.
export default function HomePage() {
  return (
    <>
      {/* Banner principal */}
      <section className="relative overflow-hidden bg-crema">
        <div className="absolute -right-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-miel/20 blur-3xl" aria-hidden />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 md:grid-cols-2 md:py-24">
          <div className="animate-aparecer">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-roble">Nueva colección 2027</p>
            <h1 className="mt-4 font-display text-4xl font-bold leading-[1.1] md:text-6xl">
              Muebles que hacen de tu casa un <em className="text-caoba">hogar</em>
            </h1>
            <p className="mt-6 max-w-md text-lg text-nogal/80">
              Maderas nobles, diseño atemporal e instalación incluida. Paga seguro con PSE y rastrea tu pedido en todo momento.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="/ofertas" className="boton boton-primario">
                Ver ofertas del mes
              </Link>
              <Link href="/categoria/salas" className="boton boton-secundario">
                Explorar catálogo
              </Link>
            </div>
          </div>

          <div className="animate-aparecer-lento relative">
            <div className="veta-madera aspect-[4/3] rounded-[2rem] shadow-lujo-hover" aria-hidden />
            {/* Tarjeta flotante */}
            <div className="absolute -bottom-6 -left-4 flex items-center gap-3 rounded-2xl bg-white/95 px-5 py-4 shadow-lujo backdrop-blur md:-left-10">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-crema text-roble">
                <TruckIcon />
              </span>
              <div>
                <p className="text-sm font-bold">Instalación incluida</p>
                <p className="text-xs text-nogal/70">En las principales ciudades</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Beneficios */}
      <section className="mx-auto -mt-8 max-w-7xl px-4">
        <ul className="relative grid gap-px overflow-hidden rounded-2xl bg-arena shadow-lujo md:grid-cols-3">
          {benefits.map((benefit) => (
            <li key={benefit.title} className="bg-white px-8 py-7 transition-colors duration-300 hover:bg-marfil">
              <p className="font-display text-lg font-semibold">{benefit.title}</p>
              <p className="mt-1 text-sm text-nogal/70">{benefit.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Categorías */}
      <section className="mx-auto max-w-7xl px-4 pt-20">
        <SectionTitle eyebrow="Explora" title="Compra por categoría" />
        <ul className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((category) => (
            <li key={category.slug}>
              <Link
                href={`/categoria/${category.slug}`}
                className="group relative flex aspect-[3/4] items-end overflow-hidden rounded-2xl shadow-suave transition-all duration-500 ease-lujo hover:-translate-y-1.5 hover:shadow-lujo-hover"
              >
                <div className="veta-madera absolute inset-0 transition-transform duration-700 ease-lujo group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-ebano/80 via-ebano/10 to-transparent" />
                <span className="relative p-4 font-display text-lg font-semibold text-white">
                  {category.name}
                  <span className="mt-1 block h-0.5 w-6 bg-miel transition-all duration-500 ease-lujo group-hover:w-12" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Ofertas del mes */}
      <section className="mx-auto max-w-7xl px-4 pt-20">
        <div className="flex items-end justify-between gap-4">
          <SectionTitle eyebrow="Solo este mes" title="Ofertas del mes" />
          <Link href="/ofertas" className="subrayado shrink-0 text-sm font-semibold text-roble">
            Ver todas
          </Link>
        </div>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {demoProducts.map((product) => (
            <li key={product.slug}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-roble">{eyebrow}</p>
      <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">{title}</h2>
    </div>
  );
}
