import Link from "next/link";
import { cacheLife } from "next/cache";
import { categories, infoLinks, site } from "@/lib/site";
import { PhoneIcon } from "@/components/icons";
import NewsletterForm from "@/components/layout/NewsletterForm";

const linkClass = "text-arena/70 transition-colors duration-300 hover:text-miel";

export default function Footer() {
  return (
    <footer className="mt-24 bg-ebano text-arena">
      {/* Newsletter: tarjeta elevada que se superpone al borde superior del footer */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="veta-madera relative -translate-y-1/2 overflow-hidden rounded-3xl px-8 py-10 shadow-lujo-hover md:px-14">
          <div className="absolute inset-0 bg-gradient-to-r from-ebano/80 via-nogal/60 to-transparent" aria-hidden />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white md:text-3xl">
                Recibe nuestras ofertas del mes
              </h2>
              <p className="mt-1 text-sm text-arena/90">
                Suscríbete y entérate primero de descuentos y lanzamientos.
              </p>
            </div>
            <NewsletterForm />
          </div>
        </div>
      </section>

      <div className="mx-auto -mt-4 grid max-w-7xl gap-10 px-4 pb-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="leading-none">
            <span className="font-display text-2xl font-bold text-white">Ébano</span>
            <span className="ml-1.5 text-[11px] font-semibold uppercase tracking-[0.3em] text-miel">
              Industries
            </span>
          </p>
          <p className="mt-4 text-sm text-arena/70">{site.description}</p>
          <ul className="mt-6 flex gap-3 text-xs font-semibold">
            {site.social.map(({ name, url }) => (
              <li key={name}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block rounded-full border border-white/15 px-4 py-2 transition-all duration-300 hover:-translate-y-0.5 hover:border-miel hover:bg-miel hover:text-ebano"
                >
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-miel">Categorías</h3>
          <ul className="mt-5 space-y-2.5 text-sm">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link href={`/categoria/${category.slug}`} className={linkClass}>
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-miel">Información</h3>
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
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-miel">Línea de atención</h3>
          <a
            href={`tel:${site.phone.replace(/\s/g, "")}`}
            className="mt-5 flex items-center gap-2 text-lg font-bold text-white transition-colors hover:text-miel"
          >
            <PhoneIcon width={20} height={20} />
            {site.phone}
          </a>
          <p className="mt-2 text-sm text-arena/70">{site.schedule}</p>
          <a href={`mailto:${site.email}`} className={`mt-2 block text-sm ${linkClass}`}>
            {site.email}
          </a>
        </div>
      </div>

      <div className="border-t border-white/10 py-6 text-center text-xs text-arena/50">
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
