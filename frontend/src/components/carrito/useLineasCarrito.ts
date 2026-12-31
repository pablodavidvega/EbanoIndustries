import { useEffect, useState } from "react";
import { contarUnidades, MAX_PRODUCTOS, refrescarCarrito, useCarrito } from "@/lib/carrito";
import type { Pagina, ProductoResumen } from "@/lib/catalogo";
import { enviar } from "@/lib/enviar";

/** Respuesta de la API y los ids que se pidieron: así se sabe cuáles ya no existen. */
type Consulta = { pedidos: Set<number>; productos: Map<number, ProductoResumen> };

export type LineaCarrito = { producto: ProductoResumen; cantidad: number };

type Resultado =
  | { estado: "cargando" }
  | { estado: "vacio" }
  | { estado: "error"; mensaje: string; reintentar: () => void }
  | {
      estado: "listo";
      lineas: LineaCarrito[];
      /** Ids que ya no se venden. */
      retirados: number[];
      unidades: number;
      subtotal: number;
      /** false si hay productos agotados, retirados o con más unidades que el stock. */
      comprable: boolean;
      /** Vuelve a pedir el carrito, los precios y el stock. */
      actualizar: () => void;
    };

export const precioFinal = (p: ProductoResumen) => p.precioOferta ?? p.precio;

/** Carrito con los datos de cada producto. El precio y el stock se leen de la API al abrir la página. */
export function useLineasCarrito(): Resultado {
  const carrito = useCarrito();
  const [consulta, setConsulta] = useState<Consulta>();
  const [error, setError] = useState<string>();
  const [intento, setIntento] = useState(0);
  const ids = carrito?.map((item) => item.id).sort((a, b) => a - b).join(",") ?? "";

  useEffect(refrescarCarrito, []);

  useEffect(() => {
    if (!ids) return;
    let vigente = true;
    enviar<Pagina<ProductoResumen>>("GET", `/api/productos?ids=${ids}&size=${MAX_PRODUCTOS}`).then((res) => {
      if (!vigente) return;
      if (res.ok) {
        setConsulta({
          pedidos: new Set(ids.split(",").map(Number)),
          productos: new Map(res.datos.items.map((p) => [p.id, p])),
        });
        setError(undefined);
      } else {
        setError(res.mensaje);
      }
    });
    return () => {
      vigente = false;
    };
  }, [ids, intento]);

  if (carrito === null) return { estado: "cargando" };
  if (carrito.length === 0) return { estado: "vacio" };
  if (error) return { estado: "error", mensaje: error, reintentar: () => setIntento((n) => n + 1) };
  // Falta la respuesta de algún producto (primera carga o agregado desde otra pestaña)
  if (!consulta || carrito.some((item) => !consulta.pedidos.has(item.id))) return { estado: "cargando" };

  const lineas = carrito.flatMap((item) => {
    const producto = consulta.productos.get(item.id);
    return producto ? [{ producto, cantidad: item.cantidad }] : [];
  });
  const retirados = carrito.filter((item) => !consulta.productos.has(item.id)).map((item) => item.id);
  const disponibles = lineas.filter((l) => l.producto.stock > 0);

  return {
    estado: "listo",
    lineas,
    retirados,
    unidades: contarUnidades(disponibles.map((l) => ({ id: l.producto.id, cantidad: l.cantidad }))),
    subtotal: disponibles.reduce((total, l) => total + precioFinal(l.producto) * l.cantidad, 0),
    comprable: retirados.length === 0 && lineas.every((l) => l.cantidad <= l.producto.stock),
    actualizar: () => {
      refrescarCarrito();
      setIntento((n) => n + 1);
    },
  };
}
