// Llamadas a la API desde el navegador.
// Usa rutas relativas (/api/...): Next las reenvía a Spring Boot (ver rewrites en next.config.ts),
// así la cookie de sesión pertenece a nuestro propio dominio.

export type Resultado<T> =
  | { ok: true; datos: T }
  | { ok: false; status: number; mensaje: string; errores: Record<string, string> };

const SIN_CONEXION = "No pudimos conectar con el servidor. Intenta de nuevo en unos segundos.";

export async function enviar<T = void>(
  metodo: "GET" | "POST" | "PUT" | "DELETE",
  ruta: string,
  cuerpo?: unknown,
): Promise<Resultado<T>> {
  try {
    const res = await fetch(ruta, {
      method: metodo,
      headers: cuerpo === undefined ? undefined : { "Content-Type": "application/json" },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    if (res.status === 204) return { ok: true, datos: undefined as T };
    const json = await res.json().catch(() => null);
    if (res.ok) return { ok: true, datos: json as T };
    return {
      ok: false,
      status: res.status,
      mensaje: json?.detail ?? SIN_CONEXION,
      errores: json?.errores ?? {},
    };
  } catch {
    return { ok: false, status: 0, mensaje: SIN_CONEXION, errores: {} };
  }
}
