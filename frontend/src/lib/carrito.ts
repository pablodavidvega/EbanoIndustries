// Carrito del visitante, guardado en el navegador (localStorage).
// Solo guarda el id y la cantidad: el nombre, el precio y el stock se piden siempre a la API.
import { useSyncExternalStore } from "react";

export type ItemCarrito = { id: number; cantidad: number };

const CLAVE = "ebano_carrito";
/** Igual al tamaño máximo de página de la API, para traer todo el carrito en una consulta. */
export const MAX_PRODUCTOS = 48;
const MAX_CANTIDAD = 999;

let items: ItemCarrito[] | undefined;
const oyentes = new Set<() => void>();

const esEnteroPositivo = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0;

/** El contenido de localStorage lo puede alterar cualquiera: se descarta lo que no sea válido. */
function interpretar(texto: string | null): ItemCarrito[] {
  try {
    const datos: unknown = JSON.parse(texto ?? "[]");
    if (!Array.isArray(datos)) return [];
    const porId = new Map<number, ItemCarrito>();
    for (const dato of datos) {
      if (esEnteroPositivo(dato?.id) && esEnteroPositivo(dato?.cantidad)) {
        porId.set(dato.id, { id: dato.id, cantidad: Math.min(dato.cantidad, MAX_CANTIDAD) });
      }
    }
    return [...porId.values()].slice(0, MAX_PRODUCTOS);
  } catch {
    return [];
  }
}

function leerNavegador(): ItemCarrito[] {
  try {
    return interpretar(localStorage.getItem(CLAVE));
  } catch {
    return []; // almacenamiento bloqueado por el navegador
  }
}

function leer(): ItemCarrito[] {
  items ??= leerNavegador();
  return items;
}

function guardar(nuevos: ItemCarrito[]) {
  items = nuevos;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nuevos));
  } catch {
    // Sin almacenamiento, el carrito dura mientras la página esté abierta
  }
  oyentes.forEach((avisar) => avisar());
}

function suscribir(avisar: () => void) {
  const recargar = () => {
    items = leerNavegador();
    avisar();
  };
  // Cambios hechos en otra pestaña
  const onStorage = (e: StorageEvent) => {
    if (e.key === CLAVE || e.key === null) recargar();
  };
  // Página restaurada con el botón "atrás"
  const onPageShow = (e: PageTransitionEvent) => {
    if (e.persisted) recargar();
  };
  oyentes.add(avisar);
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", onPageShow);
  return () => {
    oyentes.delete(avisar);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", onPageShow);
  };
}

/** Productos del carrito, o null mientras la página carga (el servidor no conoce el carrito). */
export function useCarrito(): ItemCarrito[] | null {
  return useSyncExternalStore<ItemCarrito[] | null>(suscribir, leer, () => null);
}

export function contarUnidades(carrito: ItemCarrito[]) {
  return carrito.reduce((total, item) => total + item.cantidad, 0);
}

/** Suma unidades sin pasar del stock. Devuelve false si el carrito ya tiene el máximo de productos distintos. */
export function agregarAlCarrito(id: number, cantidad: number, stock: number): boolean {
  const actuales = leer();
  const existente = actuales.find((item) => item.id === id);
  if (existente) {
    cambiarCantidad(id, Math.min(existente.cantidad + cantidad, stock));
    return true;
  }
  if (actuales.length >= MAX_PRODUCTOS) return false;
  guardar([...actuales, { id, cantidad: Math.min(cantidad, stock, MAX_CANTIDAD) }]);
  return true;
}

export function cambiarCantidad(id: number, cantidad: number) {
  const valida = Math.min(Math.max(cantidad, 1), MAX_CANTIDAD);
  guardar(leer().map((item) => (item.id === id ? { id, cantidad: valida } : item)));
}

export function quitarDelCarrito(...ids: number[]) {
  guardar(leer().filter((item) => !ids.includes(item.id)));
}
