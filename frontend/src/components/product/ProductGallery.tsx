"use client";

import { useState } from "react";
import type { Imagen } from "@/lib/catalogo";
import ProductImage from "@/components/product/ProductImage";

/** Imagen principal + miniaturas. Sin fotos muestra el relleno cálido. */
export default function ProductGallery({ imagenes, nombre }: { imagenes: Imagen[]; nombre: string }) {
  const [actual, setActual] = useState(0);
  const principal = imagenes[actual] ?? null;

  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden bg-niebla">
        <ProductImage key={principal?.url ?? "vacio"} imagen={principal} sizes="(min-width: 1024px) 50vw, 100vw" priority className="animate-aparecer" />
      </div>

      {imagenes.length > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-3">
          {imagenes.map((imagen, i) => (
            <li key={imagen.url}>
              <button
                type="button"
                onClick={() => setActual(i)}
                aria-label={`Ver foto ${i + 1} de ${nombre}`}
                aria-current={i === actual}
                className={`relative block aspect-square w-full overflow-hidden border transition-colors ${
                  i === actual ? "border-tinta" : "border-transparent hover:border-linea"
                }`}
              >
                <ProductImage imagen={imagen} sizes="120px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
