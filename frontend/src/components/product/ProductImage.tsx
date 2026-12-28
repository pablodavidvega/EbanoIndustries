import Image from "next/image";
import type { Imagen } from "@/lib/catalogo";

type Props = {
  imagen: Imagen | null;
  /** Ancho aproximado con el que se muestra, para que Next genere el tamaño justo. */
  sizes: string;
  priority?: boolean;
  className?: string;
};

/** Foto del producto o, si aún no tiene, un relleno cálido. */
export default function ProductImage({ imagen, sizes, priority, className = "" }: Props) {
  if (!imagen) {
    return <div className={`foto-calida h-full w-full ${className}`} role="img" aria-label="Foto próximamente" />;
  }
  return (
    <Image
      src={imagen.url}
      alt={imagen.alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
    />
  );
}
