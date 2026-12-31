const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatCOP(value: number) {
  return cop.format(value);
}

export function porcentajeDescuento(precio: number, precioOferta: number | null) {
  if (!precioOferta || precioOferta >= precio) return 0;
  return Math.round((1 - precioOferta / precio) * 100);
}

const fecha = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", timeZone: "America/Bogota" });

export function formatFecha(iso: string) {
  return fecha.format(new Date(iso));
}

/** Día sin hora ("2027-01-15"). Se lee en UTC para que no cambie de día por la zona horaria. */
export function formatDia(dia: string) {
  return new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${dia}T00:00:00Z`),
  );
}

const fechaHora = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Bogota",
});

export function formatFechaHora(iso: string) {
  return fechaHora.format(new Date(iso));
}

/** "220 × 85 × 95 cm" con los valores disponibles. */
export function formatMedidas(ancho: number | null, alto: number | null, profundidad: number | null) {
  const partes = [ancho, alto, profundidad].filter((v): v is number => v != null).map((v) => Number(v).toString());
  return partes.length ? `${partes.join(" × ")} cm` : null;
}
