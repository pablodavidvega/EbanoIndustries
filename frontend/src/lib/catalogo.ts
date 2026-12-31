// Tipos y utilidades del catálogo que sirven tanto en el servidor como en el navegador.
// (api.ts usa next/cache y solo puede importarse desde Server Components.)

// ---------------------------------------------------------------------
// Tipos (reflejan los DTOs de CatalogoDtos.java)
// ---------------------------------------------------------------------
export type Categoria = {
  id: number;
  nombre: string;
  slug: string;
  descripcion: string | null;
  imagenUrl: string | null;
};

export type CategoriaRef = { nombre: string; slug: string };

export type Imagen = { url: string; alt: string };

export type ProductoResumen = {
  id: number;
  slug: string;
  nombre: string;
  categoria: CategoriaRef;
  precio: number;
  precioOferta: number | null;
  imagen: Imagen | null;
  requiereInstalacion: boolean;
  disponible: boolean;
  stock: number;
};

export type ProductoDetalle = {
  id: number;
  slug: string;
  nombre: string;
  sku: string;
  descripcion: string | null;
  categoria: CategoriaRef;
  precio: number;
  precioOferta: number | null;
  ofertaHasta: string | null;
  disponible: boolean;
  stock: number;
  material: string | null;
  color: string | null;
  medidas: { anchoCm: number | null; altoCm: number | null; profundidadCm: number | null; pesoKg: number | null };
  requiereInstalacion: boolean;
  imagenes: Imagen[];
};

export type Pagina<T> = { items: T[]; page: number; size: number; total: number; totalPages: number };

export const ORDENES = [
  { valor: "relevancia", nombre: "Destacados" },
  { valor: "nuevos", nombre: "Más recientes" },
  { valor: "precio-asc", nombre: "Precio: menor a mayor" },
  { valor: "precio-desc", nombre: "Precio: mayor a menor" },
  { valor: "nombre", nombre: "Nombre A-Z" },
] as const;

export type Orden = (typeof ORDENES)[number]["valor"];

export type FiltroProductos = {
  categoria?: string;
  q?: string;
  ofertas?: boolean;
  orden?: Orden;
  /** Página empezando en 1 (en la API empieza en 0). */
  pagina?: number;
  tamano?: number;
};

// ---------------------------------------------------------------------
// Utilidades para leer searchParams
// ---------------------------------------------------------------------
export type SearchParams = Record<string, string | string[] | undefined>;

export function leerTexto(sp: SearchParams, clave: string): string | undefined {
  const valor = sp[clave];
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return texto?.trim() || undefined;
}

export function leerOrden(sp: SearchParams): Orden {
  const valor = leerTexto(sp, "orden");
  return ORDENES.some((o) => o.valor === valor) ? (valor as Orden) : "relevancia";
}

export function leerPagina(sp: SearchParams): number {
  const n = Number(leerTexto(sp, "pagina"));
  return Number.isInteger(n) && n > 0 ? n : 1;
}
