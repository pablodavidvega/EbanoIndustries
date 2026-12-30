// Tipos y utilidades de la cuenta que sirven tanto en el servidor como en el navegador.
// (sesion.ts lee cookies y solo puede importarse desde Server Components.)

// ---------------------------------------------------------------------
// Tipos (reflejan los DTOs de CuentaDtos.java)
// ---------------------------------------------------------------------
export type Usuario = {
  id: number;
  email: string;
  nombre: string;
  telefono: string | null;
  documento: string | null;
  rol: "CLIENTE" | "ADMIN";
};

export type Direccion = {
  id: number;
  departamento: string;
  ciudad: string;
  direccion: string;
  detalle: string | null;
  telefono: string | null;
  principal: boolean;
};

/**
 * Página a la que se vuelve después de iniciar sesión (?volver=/ruta).
 * Solo acepta rutas de este sitio: evita enlaces trampa que lleven a otro dominio.
 */
export function leerVolver(valor: string | string[] | undefined): string {
  const base = "http://sitio.local";
  if (typeof valor !== "string" || !valor.startsWith("/")) return "/cuenta";
  try {
    const url = new URL(valor, base);
    // El navegador lee "//otro.com" y "/\otro.com" como otro dominio
    if (url.origin !== base || url.pathname.startsWith("//")) return "/cuenta";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/cuenta";
  }
}

export const departamentos = [
  "Amazonas", "Antioquia", "Arauca", "Atlántico", "Bogotá D. C.", "Bolívar", "Boyacá", "Caldas", "Caquetá",
  "Casanare", "Cauca", "Cesar", "Chocó", "Córdoba", "Cundinamarca", "Guainía", "Guaviare", "Huila", "La Guajira",
  "Magdalena", "Meta", "Nariño", "Norte de Santander", "Putumayo", "Quindío", "Risaralda",
  "San Andrés y Providencia", "Santander", "Sucre", "Tolima", "Valle del Cauca", "Vaupés", "Vichada",
];
