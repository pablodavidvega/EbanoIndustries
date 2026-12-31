// Carrito en el navegador (localStorage). Solo guarda ids y cantidades: el nombre, el precio y el
// stock se piden siempre a la API.
//
// - Visitante: este es el único carrito (dueno = null).
// - Con sesión: el carrito real está en la cuenta y esto es una copia (dueno = id del usuario).
//   Cada cambio se ve de inmediato y luego se envía a /api/carrito.
import { useSyncExternalStore } from "react";
import { enviar, type Resultado } from "@/lib/enviar";

export type ItemCarrito = { id: number; cantidad: number };
type Estado = { dueno: number | null; items: ItemCarrito[] };

const CLAVE = "ebano_carrito";
/** Igual al tamaño máximo de página de la API, para traer todo el carrito en una consulta. */
export const MAX_PRODUCTOS = 48;
const MAX_CANTIDAD = 999;

let estado: Estado | undefined;
let aviso: string | null = null;
const oyentes = new Set<() => void>();
const notificar = () => oyentes.forEach((avisar) => avisar());

const esEnteroPositivo = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0;

// ---------------------------------------------------------------------
// Copia local
// ---------------------------------------------------------------------

/** El contenido de localStorage lo puede alterar cualquiera: se descarta lo que no sea válido. */
function interpretar(texto: string | null): Estado {
  try {
    const datos = JSON.parse(texto ?? "null");
    const porId = new Map<number, ItemCarrito>();
    for (const dato of Array.isArray(datos?.items) ? datos.items : []) {
      if (esEnteroPositivo(dato?.id) && esEnteroPositivo(dato?.cantidad)) {
        porId.set(dato.id, { id: dato.id, cantidad: Math.min(dato.cantidad, MAX_CANTIDAD) });
      }
    }
    return {
      dueno: esEnteroPositivo(datos?.dueno) ? datos.dueno : null,
      items: [...porId.values()].slice(0, MAX_PRODUCTOS),
    };
  } catch {
    return { dueno: null, items: [] };
  }
}

function leerNavegador(): Estado {
  try {
    return interpretar(localStorage.getItem(CLAVE));
  } catch {
    return { dueno: null, items: [] }; // almacenamiento bloqueado por el navegador
  }
}

function leer(): Estado {
  estado ??= leerNavegador();
  return estado;
}

function guardar(nuevo: Estado) {
  estado = nuevo;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nuevo));
  } catch {
    // Sin almacenamiento, el carrito dura mientras la página esté abierta
  }
  notificar();
}

function avisar(mensaje: string | null) {
  aviso = mensaje;
  notificar();
}

function suscribir(alCambiar: () => void) {
  const recargar = () => {
    estado = leerNavegador();
    alCambiar();
  };
  // Cambios hechos en otra pestaña
  const onStorage = (e: StorageEvent) => {
    if (e.key === CLAVE || e.key === null) recargar();
  };
  // Página restaurada con el botón "atrás"
  const onPageShow = (e: PageTransitionEvent) => {
    if (e.persisted) recargar();
  };
  oyentes.add(alCambiar);
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", onPageShow);
  return () => {
    oyentes.delete(alCambiar);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", onPageShow);
  };
}

// ---------------------------------------------------------------------
// Sincronización con la cuenta
// ---------------------------------------------------------------------

let identificar: () => void;
/** Se cumple cuando se sabe si hay sesión (ver iniciarCarrito). */
const identificado = new Promise<void>((resolver) => {
  identificar = resolver;
});
/** Las peticiones van de una en una, para que lleguen en el orden en que se hicieron los cambios. */
let cola: Promise<unknown> = identificado;
let pendientes = 0;

const verCuenta = () => enviar<ItemCarrito[]>("GET", "/api/carrito");

function encolar(peticion: () => Promise<Resultado<ItemCarrito[]>>) {
  pendientes++;
  cola = cola.then(async () => {
    // Un visitante no tiene nada que enviar
    const res = leer().dueno === null ? null : await peticion();
    pendientes--;
    if (!res) return;

    if (res.ok) {
      // Con más cambios en camino, la respuesta ya está desactualizada: se usa la del último
      if (pendientes === 0) guardar({ dueno: leer().dueno, items: res.datos });
    } else if (res.status === 401) {
      // La sesión venció: sigue como carrito de visitante y se unirá al volver a ingresar
      guardar({ dueno: null, items: leer().items });
    } else {
      avisar(`No guardamos el último cambio del carrito. ${res.mensaje}`);
      const cuenta = await verCuenta();
      if (cuenta.ok && pendientes === 0) guardar({ dueno: leer().dueno, items: cuenta.datos });
    }
  });
}

/**
 * Se llama en cada carga de página, cuando ya se sabe quién es el usuario (null = visitante).
 * Al ingresar, une el carrito del visitante con el de la cuenta.
 */
export async function iniciarCarrito(usuarioId: number | null) {
  const { dueno, items } = leer();

  if (usuarioId === null) {
    // Se cerró la sesión: el carrito queda en la cuenta, no en este navegador
    if (dueno !== null) guardar({ dueno: null, items: [] });
  } else if (dueno === null && items.length > 0) {
    const res = await enviar<ItemCarrito[]>("POST", "/api/carrito/unir", { items });
    // Si falla, sigue como carrito de visitante y se intenta en la próxima carga
    if (res.ok) guardar({ dueno: usuarioId, items: pendientes === 0 ? res.datos : leer().items });
  } else {
    if (dueno !== usuarioId) guardar({ dueno: usuarioId, items: dueno === null ? items : [] });
    encolar(verCuenta);
  }
  identificar();
}

/** Espera a que la cuenta tenga todos los cambios hechos en el carrito. */
export async function carritoGuardado() {
  await cola;
}

/** Trae los cambios hechos en otros dispositivos. Para el visitante no hace nada. */
export function refrescarCarrito() {
  encolar(verCuenta);
}

// ---------------------------------------------------------------------
// Para los componentes
// ---------------------------------------------------------------------

/** Productos del carrito, o null mientras la página carga (el servidor no conoce el carrito). */
export function useCarrito(): ItemCarrito[] | null {
  return useSyncExternalStore<ItemCarrito[] | null>(suscribir, () => leer().items, () => null);
}

/** Mensaje si el último cambio no se pudo guardar en la cuenta. */
export function useAvisoCarrito(): string | null {
  return useSyncExternalStore(suscribir, () => aviso, () => null);
}

export function contarUnidades(carrito: ItemCarrito[]) {
  return carrito.reduce((total, item) => total + item.cantidad, 0);
}

/** Suma unidades sin pasar del stock. Devuelve false si el carrito ya tiene el máximo de productos distintos. */
export function agregarAlCarrito(id: number, cantidad: number, stock: number): boolean {
  const { items } = leer();
  const existente = items.find((item) => item.id === id);
  if (!existente && items.length >= MAX_PRODUCTOS) return false;
  cambiarCantidad(id, Math.min((existente?.cantidad ?? 0) + cantidad, stock));
  return true;
}

/** Fija la cantidad; si el producto no estaba, lo agrega. */
export function cambiarCantidad(id: number, cantidad: number) {
  const { dueno, items } = leer();
  const nuevo = { id, cantidad: Math.min(Math.max(cantidad, 1), MAX_CANTIDAD) };
  const existe = items.some((item) => item.id === id);
  avisar(null);
  guardar({ dueno, items: existe ? items.map((item) => (item.id === id ? nuevo : item)) : [...items, nuevo] });
  encolar(() => enviar("PUT", `/api/carrito/${id}`, { cantidad: nuevo.cantidad }));
}

export function quitarDelCarrito(...ids: number[]) {
  const { dueno, items } = leer();
  avisar(null);
  guardar({ dueno, items: items.filter((item) => !ids.includes(item.id)) });
  for (const id of ids) encolar(() => enviar("DELETE", `/api/carrito/${id}`));
}
