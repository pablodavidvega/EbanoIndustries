package com.ebanoindustries.api.carrito;

import java.util.List;

import com.ebanoindustries.api.catalogo.CatalogoService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Peticiones y respuestas JSON del carrito. */
public final class CarritoDtos {

    /** Igual al tamaño máximo de página del catálogo: el carrito se muestra con una sola consulta. */
    static final int MAX_PRODUCTOS = CatalogoService.TAMANO_MAXIMO;
    static final int MAX_CANTIDAD = 999;

    private CarritoDtos() {
    }

    /** `id` es el del producto. El precio y el stock se consultan en el catálogo. */
    public record ItemDto(@NotNull Long id, @Min(1) @Max(MAX_CANTIDAD) int cantidad) {
    }

    public record CantidadRequest(@Min(1) @Max(MAX_CANTIDAD) int cantidad) {
    }

    public record UnirRequest(@NotNull @Size(max = MAX_PRODUCTOS) List<@NotNull @Valid ItemDto> items) {
    }
}
