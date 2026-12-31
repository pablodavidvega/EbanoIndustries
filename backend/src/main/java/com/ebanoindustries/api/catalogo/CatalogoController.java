package com.ebanoindustries.api.catalogo;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ebanoindustries.api.catalogo.CatalogoDtos.CategoriaDto;
import com.ebanoindustries.api.catalogo.CatalogoDtos.PageDto;
import com.ebanoindustries.api.catalogo.CatalogoDtos.ProductoDetalleDto;
import com.ebanoindustries.api.catalogo.CatalogoDtos.ProductoResumenDto;
import com.ebanoindustries.api.catalogo.CatalogoService.FiltroProductos;

/** Endpoints públicos del catálogo (solo lectura). */
@RestController
@RequestMapping("/api")
public class CatalogoController {

    private final CatalogoService catalogo;

    public CatalogoController(CatalogoService catalogo) {
        this.catalogo = catalogo;
    }

    @GetMapping("/categorias")
    public List<CategoriaDto> categorias() {
        return catalogo.listarCategorias();
    }

    @GetMapping("/categorias/{slug}")
    public CategoriaDto categoria(@PathVariable String slug) {
        return catalogo.obtenerCategoria(slug);
    }

    /**
     * Listado con filtros combinables.
     * Ej.: /api/productos?categoria=salas&q=sofa&ofertas=true&orden=precio-asc&page=0&size=12
     * Con ids=1,2,3 trae solo esos productos (lo usa el carrito para leer precio y stock actuales).
     */
    @GetMapping("/productos")
    public PageDto<ProductoResumenDto> productos(
            @RequestParam(required = false) List<Long> ids,
            @RequestParam(required = false) String categoria,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean ofertas,
            @RequestParam(required = false) String orden,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return catalogo.listarProductos(
                new FiltroProductos(ids, categoria, q, ofertas, OrdenProductos.desde(orden), page, size));
    }

    @GetMapping("/productos/{slug}")
    public ProductoDetalleDto producto(@PathVariable String slug) {
        return catalogo.obtenerProducto(slug);
    }
}
