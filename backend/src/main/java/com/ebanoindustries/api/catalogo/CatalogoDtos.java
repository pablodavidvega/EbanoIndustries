package com.ebanoindustries.api.catalogo;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Respuestas JSON del catálogo. */
public final class CatalogoDtos {

    private CatalogoDtos() {
    }

    public record CategoriaDto(Long id, String nombre, String slug, String descripcion, String imagenUrl) {

        static CategoriaDto de(Categoria c) {
            return new CategoriaDto(c.getId(), c.getNombre(), c.getSlug(), c.getDescripcion(), c.getImagenUrl());
        }
    }

    public record CategoriaRef(String nombre, String slug) {
    }

    public record ImagenDto(String url, String alt) {
    }

    /** Producto tal como aparece en listados (tarjeta). */
    public record ProductoResumenDto(
            Long id,
            String slug,
            String nombre,
            CategoriaRef categoria,
            BigDecimal precio,
            BigDecimal precioOferta,
            ImagenDto imagen,
            boolean requiereInstalacion,
            boolean disponible,
            int stock) {
    }

    public record MedidasDto(BigDecimal anchoCm, BigDecimal altoCm, BigDecimal profundidadCm, BigDecimal pesoKg) {
    }

    /** Ficha completa del producto. */
    public record ProductoDetalleDto(
            Long id,
            String slug,
            String nombre,
            String sku,
            String descripcion,
            CategoriaRef categoria,
            BigDecimal precio,
            BigDecimal precioOferta,
            Instant ofertaHasta,
            boolean disponible,
            int stock,
            String material,
            String color,
            MedidasDto medidas,
            boolean requiereInstalacion,
            List<ImagenDto> imagenes) {
    }

    /** Página de resultados. `page` empieza en 0. */
    public record PageDto<T>(List<T> items, int page, int size, long total, int totalPages) {
    }
}
