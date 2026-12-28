import Link from "next/link";
import { cacheLife } from "next/cache";
import { infoLinks, site } from "@/lib/site";
import { getCategorias } from "@/lib/api";
import NewsletterForm from "@/components/layout/NewsletterForm";

const linkClass = "text-gris transition-colors duration-300 hover:text-tinta";
const headingClass = "text-[13px] font-medium uppercase tracking-[0.22em]";

export default async function Footer() {
  const categorias = await getCategorias();

  return (
    <footer className="border-t border-linea bg-white">
      {/* Newsletter */}
      <section className="border-b border-linea bg-niebla">
        <div className="mx-auto max-w-2xl px-5 py-16 text-center">
          <h2 className="font-serif text-4xl md:text-5xl">Newsletter</h2>
          <p className="mt-3 text-sm text-gris">
            Suscríbete y recibe primero nuestras ofertas del mes y lanzamientos.
          </p>
          <NewsletterForm />
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="leading-none">
            <span className="block font-serif text-3xl tracking-[0.08em]">ÉBANO</span>
            <span className="mt-1 block text-[10px] uppercase tracking-[0.5em] text-gris">Industries</span>
          </p>
          <p className="mt-5 text-sm text-gris">{site.description}</p>
          <ul className="mt-6 flex gap-5 text-[13px] uppercase tracking-[0.18em]">
            {site.social.map(({ name, url }) => (
              <li key={name}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="subrayado">
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className={headingClass}>Categorías</h3>
          <ul className="mt-5 space-y-2.5 text-sm">
            {categorias.map((category) => (
              <li key={category.slug}>
                <Link href={`/categoria/${category.slug}`} className={linkClass}>
                  {category.nombre}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className={headingClass}>Información</h3>
          <ul className="mt-5 space-y-2.5 text-sm">
            {infoLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClass}>
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className={headingClass}>Línea de atención</h3>
          <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="mt-5 block text-lg tracking-[0.05em]">
            {site.phone}
          </a>
          <p className="mt-2 text-sm text-gris">{site.schedule}</p>
          <a href={`mailto:${site.email}`} className={`mt-2 block text-sm ${linkClass}`}>
            {site.email}
          </a>
        </div>
      </div>

      <div className="border-t border-linea py-6 text-center text-[13px] uppercase tracking-[0.15em] text-gris">
        © <CurrentYear /> {site.name}. Todos los derechos reservados.
      </div>
    </footer>
  );
}

// Con Cache Components, la fecha se cachea en vez de leerse en cada render.
async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
