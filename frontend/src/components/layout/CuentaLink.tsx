import Link from "next/link";
import { getUsuario } from "@/lib/sesion";
import IniciarCarrito from "@/components/carrito/IniciarCarrito";
import { UserIcon } from "@/components/icons";

/** Ícono de cuenta del header. Con sesión muestra un punto de acento y lleva a /cuenta. */
export function CuentaIcono({ nombre }: { nombre?: string }) {
  return (
    <Link
      href={nombre ? "/cuenta" : "/ingresar"}
      className="relative hidden p-2 transition-colors duration-300 hover:text-acento sm:block"
      aria-label={nombre ? `Mi cuenta, ${nombre}` : "Ingresar"}
    >
      <UserIcon />
      {nombre && <span aria-hidden className="absolute right-1.5 top-1.5 size-2 bg-acento" />}
    </Link>
  );
}

/** Lee la sesión: va dentro de <Suspense>. Si la API falla, el header se ve como sin sesión. */
export default async function CuentaLink() {
  // undefined = no se sabe si hay sesión: el carrito no se toca
  const usuario = await getUsuario().catch(() => undefined);
  return (
    <>
      <CuentaIcono nombre={usuario?.nombre} />
      {usuario !== undefined && <IniciarCarrito usuarioId={usuario?.id ?? null} />}
    </>
  );
}
