import Link from "next/link";
import { getCategorias, getProductos } from "@/lib/api";
import ProductCard from "@/components/product/ProductCard";
import SectionTitle from "@/components/ui/SectionTitle";

const services = [
  { title: "Instalación incluida", text: "Armamos e instalamos tus muebles en casa." },
  { title: "Pago seguro con PSE", text: "Paga directo desde tu banco." },
  { title: "Asesoría personalizada", text: "Te ayudamos a elegir por WhatsApp." },
  { title: "Rastreo de tu pedido", text: "Sigue cada paso hasta la instalación." },
];

// Página de inicio. Los datos vienen de la API y se cachean unos minutos.
export default async function HomePage() {
  const [ofertas, categorias] = await Promise.all([getProductos({ ofertas: true, tamano: 4 }), getCategorias()]);

  return (
    <>
      {/* Hero: fotografía de ambiente a sangre completa */}
      <section className="relative flex min-h-[78vh] items-center justify-center overflow-hidden">
        {/* TODO: reemplazar por <Image fill priority> con la foto de ambiente real */}
        <div className="foto-calida absolute inset-0" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/20 to-black/45" aria-hidden />

        <div className="relative animate-aparecer px-5 text-center text-white">
          <p className="text-[13px] uppercase tracking-[0.4em]">Nueva colección</p>
          <h1 className="mt-5 font-serif text-5xl font-normal leading-[1.05] md:text-7xl">
            El arte de habitar
            <br />
            <em className="font-light">tu hogar</em>
          </h1>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/ofertas" className="boton boton-claro">
              Ver ofertas del mes
            </Link>
          </div>
        </div>
      </section>

      {/* Servicios */}
      <section aria-label="Nuestros servicios" className="border-b border-linea">
        <ul className="mx-auto grid max-w-7xl grid-cols-2 lg:grid-cols-4">
          {services.map((service, index) => (
            <li
              key={service.title}
              className={`px-5 py-8 text-center ${index > 0 ? "lg:border-l" : ""} ${index % 2 === 1 ? "border-l" : ""} ${
                index > 1 ? "border-t lg:border-t-0" : ""
              } border-linea`}
            >
              <p className="text-[13px] font-medium uppercase tracking-[0.2em]">{service.title}</p>
              <p className="mt-1.5 text-sm text-gris">{service.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Ofertas del mes */}
      {ofertas.items.length > 0 && (
        <section aria-labelledby="ofertas-titulo" className="mx-auto max-w-7xl px-5 py-20 md:py-28">
          <SectionTitle id="ofertas-titulo" eyebrow="Solo este mes" title="Ofertas del mes" />
          <ul className="mt-14 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4 lg:gap-x-8">
            {ofertas.items.map((producto) => (
              <li key={producto.id}>
                <ProductCard product={producto} />
              </li>
            ))}
          </ul>
          <div className="mt-14 text-center">
            <Link href="/ofertas" className="boton boton-linea">
              Ver todas las ofertas
            </Link>
          </div>
        </section>
      )}

      {/* Banner de marca con el color de acento */}
      <section className="bg-acento text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-20">
          <div className="text-center md:text-left">
            <p className="text-[13px] uppercase tracking-[0.35em] text-white/80">Diseñado para durar</p>
            <h2 className="mt-4 font-serif text-4xl leading-tight md:text-5xl">
              Maderas nobles, <em className="font-light">acabados a mano</em>
            </h2>
            <p className="mt-5 text-white/85 md:max-w-md">
              Cada pieza se fabrica con materiales seleccionados y llega a tu casa lista para disfrutar, con instalación
              incluida.
            </p>
            <Link href="/nosotros" className="boton boton-claro mt-8">
              Conoce nuestra historia
            </Link>
          </div>
          <div className="foto-calida aspect-[4/3]" aria-hidden />
        </div>
      </section>

      {/* Categorías */}
      {categorias.length > 0 && (
        <section aria-labelledby="categorias-titulo" className="mx-auto max-w-7xl px-5 py-20 md:py-28">
          <SectionTitle id="categorias-titulo" eyebrow="Explora" title="Espacios para cada momento" />
          <ul className="mt-14 grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">
            {categorias.map((categoria) => (
              <li key={categoria.slug}>
                <Link
                  href={`/categoria/${categoria.slug}`}
                  className="group relative block aspect-[4/5] overflow-hidden md:aspect-[4/3]"
                >
                  <div className="foto-calida absolute inset-0 transition-transform duration-[1200ms] ease-suave group-hover:scale-[1.05]" />
                  <div className="absolute inset-0 bg-black/15 transition-colors duration-500 group-hover:bg-black/30" />
                  <span className="absolute inset-x-0 bottom-6 text-center text-white">
                    <span className="block font-serif text-2xl md:text-3xl">{categoria.nombre}</span>
                    <span className="subrayado mt-2 inline-block text-[12px] uppercase tracking-[0.25em]">
                      Ver colección
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
