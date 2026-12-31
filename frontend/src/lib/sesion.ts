// Sesión del usuario (solo servidor). Úsalo siempre dentro de <Suspense>: lee cookies.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Pedido, PedidoResumen } from "@/lib/pedido";
import type { Direccion, Usuario } from "@/lib/usuario";

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

/** La crea la API: ver SesionService.java. */
const COOKIE_SESION = "ebano_sesion";

/** GET a la API en nombre del usuario. null si no hay sesión válida o el dato no existe. */
async function getConSesion<T>(path: string): Promise<T | null> {
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  if (!token) return null;
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Accept: "application/json", Cookie: `${COOKIE_SESION}=${token}` },
    cache: "no-store",
  });
  if (res.status === 401 || res.status === 404) return null;
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

/** Usuario actual o null. cache() evita repetir la consulta dentro de una misma página. */
export const getUsuario = cache(() => getConSesion<Usuario>("/api/auth/me"));

/** Usuario actual; si no hay sesión, lleva a /ingresar y luego regresa a `ruta`. */
export async function exigirUsuario(ruta: string): Promise<Usuario> {
  const usuario = await getUsuario();
  if (!usuario) redirect(`/ingresar?volver=${encodeURIComponent(ruta)}`);
  return usuario;
}

export async function getDirecciones(): Promise<Direccion[]> {
  return (await getConSesion<Direccion[]>("/api/cuenta/direcciones")) ?? [];
}

export async function getPedidos(): Promise<PedidoResumen[]> {
  return (await getConSesion<PedidoResumen[]>("/api/pedidos")) ?? [];
}

/** null si no existe o es de otra persona. */
export function getPedido(codigo: string): Promise<Pedido | null> {
  return getConSesion<Pedido>(`/api/pedidos/${encodeURIComponent(codigo)}`);
}
