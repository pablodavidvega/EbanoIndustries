import type { Pagina } from "@/lib/catalogo";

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

export const ESTADOS_PAGO = {
  PENDIENTE: "En proceso",
  APROBADO: "Aprobado",
  RECHAZADO: "Rechazado",
  ANULADO: "Anulado",
  ERROR: "Con error",
} as const;

export type EstadoPago = keyof typeof ESTADOS_PAGO;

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
  /** Última transacción que llegó a Wompi. */
  pago: EstadoPago | null;
};

// ---------------------------------------------------------------------
// Panel de administración (PedidosAdminDtos.java)
// ---------------------------------------------------------------------
export type EstadoInstalacion = keyof typeof ESTADOS_INSTALACION;

export type FilaPedido = PedidoResumen & { cliente: string; ciudad: string; instalacion: EstadoInstalacion | null };

export type ListadoPedidos = {
  pagina: Pagina<FilaPedido>;
  conteos: Partial<Record<EstadoPedido, number>>;
  /** Pedidos con dinero por devolver. */
  porDevolver: number;
};

export type PagoAdmin = {
  id: number;
  estado: EstadoPago;
  metodo: string | null;
  monto: number;
  transaccionId: string;
  devolucion: "PENDIENTE" | "HECHA" | null;
  novedad: string | null;
  fecha: string;
};

export type PedidoAdmin = {
  pedido: Pedido;
  cliente: { nombre: string; email: string; telefono: string | null; documento: string | null };
  /** Datos internos: el cliente no los ve. */
  tecnico: { nombre: string | null; telefono: string | null; notas: string | null } | null;
  siguientes: EstadoPedido[];
  siguientesInstalacion: EstadoInstalacion[];
  sePuedeAgendar: boolean;
  sePuedeSimularPago: boolean;
  pagos: PagoAdmin[];
};

export type FilaInstalacion = {
  codigo: string;
  estado: EstadoInstalacion;
  estadoPedido: EstadoPedido;
  fecha: string | null;
  franja: string | null;
  tecnico: string | null;
  cliente: string;
  telefono: string;
  direccion: string;
  ciudad: string;
};
