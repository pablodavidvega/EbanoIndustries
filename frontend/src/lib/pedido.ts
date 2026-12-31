// Tipos de los pedidos (reflejan los DTOs de PedidoDtos.java). Sirven en el servidor y en el navegador.

export const ESTADOS_PEDIDO = {
  PENDIENTE_PAGO: "Pendiente de pago",
  PAGADO: "Pagado",
  EN_PREPARACION: "En preparación",
  DESPACHADO: "Despachado",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
} as const;

export const ESTADOS_INSTALACION = {
  PENDIENTE: "Por agendar",
  AGENDADA: "Agendada",
  EN_CAMINO: "En camino",
  INSTALADA: "Instalada",
  CANCELADA: "Cancelada",
} as const;

export type EstadoPedido = keyof typeof ESTADOS_PEDIDO;

export type Paso<E extends string> = { estado: E; nota: string | null; fecha: string };

export type Instalacion = {
  estado: keyof typeof ESTADOS_INSTALACION;
  /** Día agendado (AAAA-MM-DD). */
  fecha: string | null;
  franja: string | null;
  historial: Paso<keyof typeof ESTADOS_INSTALACION>[];
};

/** Lo que se ve al rastrear sin sesión. */
export type Rastreo = {
  codigo: string;
  estado: EstadoPedido;
  creadoEn: string;
  items: { nombre: string; cantidad: number }[];
  historial: Paso<EstadoPedido>[];
  instalacion: Instalacion | null;
};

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
  historial: Paso<EstadoPedido>[];
  instalacion: Instalacion | null;
};
