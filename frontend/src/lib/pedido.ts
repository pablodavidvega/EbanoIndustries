// Tipos de los pedidos (reflejan los DTOs de PedidoDtos.java). Sirven en el servidor y en el navegador.

export const ESTADOS_PEDIDO = {
  PENDIENTE_PAGO: "Pendiente de pago",
  PAGADO: "Pagado",
  EN_PREPARACION: "En preparación",
  DESPACHADO: "Despachado",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
} as const;

export type EstadoPedido = keyof typeof ESTADOS_PEDIDO;

export type PedidoResumen = {
  codigo: string;
  estado: EstadoPedido;
  total: number;
  unidades: number;
  creadoEn: string;
};

export type Pedido = {
  codigo: string;
  estado: EstadoPedido;
  /** A precio normal, antes de las ofertas. */
  subtotal: number;
  descuento: number;
  costoEnvio: number;
  total: number;
  envio: {
    nombre: string;
    telefono: string;
    departamento: string;
    ciudad: string;
    direccion: string;
    detalle: string | null;
  };
  notas: string | null;
  creadoEn: string;
  venceEn: string | null;
  items: { nombre: string; sku: string; precioUnitario: number; cantidad: number; subtotal: number }[];
  historial: { estado: EstadoPedido; nota: string | null; fecha: string }[];
};
