// Cliente de la API de Spring Boot (solo se usa en Server Components).
import { cacheLife, cacheTag } from "next/cache";
import type { Categoria, FiltroProductos, Pagina, ProductoDetalle, ProductoResumen } from "@/lib/catalogo";

export * from "@/lib/catalogo";

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

const PAGINA_VACIA: Pagina<ProductoResumen> = { items: [], page: 0, size: 0, total: 0, totalPages: 0 };

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new ApiError(res.status, `GET ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

/** null si la API responde 404; cualquier otro error se propaga. */
async function getJsonOrNull<T>(path: string): Promise<T | null> {
  try {
    return await getJson<T>(path);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

// ---------------------------------------------------------------------
// Consultas cacheadas. El catálogo cambia poco: se refresca cada pocos
// minutos y se puede invalidar con la etiqueta "catalogo".
//
// Importante: las funciones con "use cache" LANZAN el error si la API
// falla, porque un error nunca se guarda en caché. El respaldo vacío se
// aplica afuera (funciones públicas), así un fallo momentáneo no deja el
// sitio vacío durante minutos.
// ---------------------------------------------------------------------

async function categoriasCacheadas(): Promise<Categoria[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");
  return getJson<Categoria[]>("/api/categorias");
}

async function categoriaCacheada(slug: string): Promise<Categoria | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");
  return getJsonOrNull<Categoria>(`/api/categorias/${encodeURIComponent(slug)}`);
}

async function productosCacheados(query: string): Promise<Pagina<ProductoResumen>> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");
  return getJson<Pagina<ProductoResumen>>(`/api/productos?${query}`);
}

async function productoCacheado(slug: string): Promise<ProductoDetalle | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo", `producto-${slug}`);
  return getJsonOrNull<ProductoDetalle>(`/api/productos/${encodeURIComponent(slug)}`);
}

// ---------------------------------------------------------------------
// API pública para las páginas
// ---------------------------------------------------------------------

/** Si la API no responde devuelve [] para que el menú y el inicio no rompan el sitio. */
export async function getCategorias(): Promise<Categoria[]> {
  try {
    return await categoriasCacheadas();
  } catch (error) {
    console.error("[api] No se pudieron cargar las categorías:", (error as Error).message);
    return [];
  }
}

/** null si la categoría no existe. Si la API falla, se muestra la página de error. */
export function getCategoria(slug: string): Promise<Categoria | null> {
  return categoriaCacheada(slug);
}

/** Si la API no responde devuelve una página vacía. */
export async function getProductos(filtro: FiltroProductos): Promise<Pagina<ProductoResumen>> {
  const params = new URLSearchParams();
  if (filtro.categoria) params.set("categoria", filtro.categoria);
  if (filtro.q) params.set("q", filtro.q);
  if (filtro.ofertas) params.set("ofertas", "true");
  if (filtro.orden) params.set("orden", filtro.orden);
  params.set("page", String(Math.max((filtro.pagina ?? 1) - 1, 0)));
  params.set("size", String(filtro.tamano ?? 12));

  try {
    return await productosCacheados(params.toString());
  } catch (error) {
    console.error("[api] No se pudieron cargar los productos:", (error as Error).message);
    return PAGINA_VACIA;
  }
}

/** null si el producto no existe. Si la API falla, se muestra la página de error. */
export function getProducto(slug: string): Promise<ProductoDetalle | null> {
  return productoCacheado(slug);
}
