// Título de bloque: serif grande y centrado (ej. "Ofertas del mes").
export default function SectionTitle({ eyebrow, title, id }: { eyebrow?: string; title: string; id?: string }) {
  return (
    <header className="text-center">
      {eyebrow && <p className="text-[11px] uppercase tracking-[0.3em] text-acento">{eyebrow}</p>}
      <h2 id={id} className="mt-3 font-serif text-4xl font-normal leading-tight md:text-5xl">
        {title}
      </h2>
    </header>
  );
}
