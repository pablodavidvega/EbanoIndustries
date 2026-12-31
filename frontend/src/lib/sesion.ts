// Sesión del usuario (solo servidor). Úsalo siempre dentro de <Suspense>: lee cookies.
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { FilaInstalacion, ListadoPedidos, Pedido, PedidoAdmin, PedidoResumen } from "@/lib/pedido";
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

// ---------------------------------------------------------------------
// Panel de administración. La protección real está en la API (/api/admin/**).
// ---------------------------------------------------------------------

/** Usuario administrador. Sin sesión lleva a /ingresar; un cliente ve "no encontrado". */
export async function exigirAdmin(ruta: string): Promise<Usuario> {
  const usuario = await exigirUsuario(ruta);
  if (usuario.rol !== "ADMIN") notFound();
  return usuario;
}

export async function getPedidosAdmin(filtro: {
  estado?: string;
  q?: string;
  porDevolver?: boolean;
  pagina: number;
}): Promise<ListadoPedidos> {
  const params = new URLSearchParams({ page: String(filtro.pagina - 1) });
  if (filtro.estado) params.set("estado", filtro.estado);
  if (filtro.q) params.set("q", filtro.q);
  if (filtro.porDevolver) params.set("porDevolver", "true");
  const listado = await getConSesion<ListadoPedidos>(`/api/admin/pedidos?${params}`);
  return listado ?? { pagina: { items: [], page: 0, size: 0, total: 0, totalPages: 0 }, conteos: {}, porDevolver: 0 };
}

export function getPedidoAdmin(codigo: string): Promise<PedidoAdmin | null> {
  return getConSesion<PedidoAdmin>(`/api/admin/pedidos/${encodeURIComponent(codigo)}`);
}

export async function getInstalaciones(): Promise<FilaInstalacion[]> {
  return (await getConSesion<FilaInstalacion[]>("/api/admin/instalaciones")) ?? [];
}
