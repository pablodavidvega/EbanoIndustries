import { useRouter } from "next/navigation";
import { useState } from "react";
import { enviar } from "@/lib/enviar";

/** Envía un cambio del panel y vuelve a leer la página. */
export function useAccion() {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string>();
  const [errores, setErrores] = useState<Record<string, string>>({});

  async function ejecutar(metodo: "POST" | "PUT", ruta: string, cuerpo?: unknown): Promise<boolean> {
    setEnviando(true);
    setMensaje(undefined);
    setErrores({});
    const res = await enviar(metodo, ruta, cuerpo);
    if (!res.ok) {
      setMensaje(res.mensaje);
      setErrores(res.errores);
    }
    setEnviando(false);
    // También si falla: con un 409, otra persona pudo cambiar el pedido
    if (res.ok || res.status === 409) router.refresh();
    return res.ok;
  }

  return { enviando, mensaje, errores, ejecutar };
}
