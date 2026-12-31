package com.ebanoindustries.api.catalogo;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ebanoindustries.api.catalogo.CatalogoDtos.CategoriaDto;
import com.ebanoindustries.api.catalogo.CatalogoDtos.CategoriaRef;
import com.ebanoindustries.api.catalogo.CatalogoDtos.ImagenDto;
import com.ebanoindustries.api.catalogo.CatalogoDtos.MedidasDto;
import com.ebanoindustries.api.catalogo.CatalogoDtos.PageDto;
import com.ebanoindustries.api.catalogo.CatalogoDtos.ProductoDetalleDto;
import com.ebanoindustries.api.catalogo.CatalogoDtos.ProductoResumenDto;

@Service
@Transactional(readOnly = true)
public class CatalogoService {

    public static final int TAMANO_MAXIMO = 48;

    /** Criterios del listado; todos opcionales. */
    public record FiltroProductos(List<Long> ids, String categoria, String q, boolean soloOfertas,
            OrdenProductos orden, int page, int size) {
    }

    private final CategoriaRepository categorias;
    private final ProductoRepository productos;
    private final ProductoImagenRepository imagenes;
    private final OfertaRepository ofertas;
    private final Clock clock;

    public CatalogoService(CategoriaRepository categorias, ProductoRepository productos,
            ProductoImagenRepository imagenes, OfertaRepository ofertas, Clock clock) {
        this.categorias = categorias;
        this.productos = productos;
        this.imagenes = imagenes;
        this.ofertas = ofertas;
        this.clock = clock;
    }

    public List<CategoriaDto> listarCategorias() {
        return categorias.findByActivaTrueOrderByOrdenAscNombreAsc().stream().map(CategoriaDto::de).toList();
    }

    public CategoriaDto obtenerCategoria(String slug) {
        return categorias.findBySlugAndActivaTrue(slug)
                .map(CategoriaDto::de)
                .orElseThrow(() -> noEncontrado("La categoría no existe"));
    }

    public PageDto<ProductoResumenDto> listarProductos(FiltroProductos filtro) {
        Instant ahora = clock.instant();

        Specification<Producto> spec = ProductoSpecs.visible();
        if (filtro.ids() != null) {
            spec = spec.and(ProductoSpecs.conIds(filtro.ids()));
        }
        if (tieneTexto(filtro.categoria())) {
            spec = spec.and(ProductoSpecs.deCategoria(filtro.categoria().trim()));
        }
        if (tieneTexto(filtro.q())) {
            spec = spec.and(ProductoSpecs.busqueda(filtro.q()));
        }
        if (filtro.soloOfertas()) {
            spec = spec.and(ProductoSpecs.enOferta(ahora));
        }

        int page = Math.max(filtro.page(), 0);
        int size = Math.clamp(filtro.size(), 1, TAMANO_MAXIMO);
        Page<Producto> resultado = productos.findAll(spec, PageRequest.of(page, size, filtro.orden().sort()));

        List<Long> ids = resultado.getContent().stream().map(Producto::getId).toList();
        Map<Long, Oferta> ofertasVigentes = ofertasVigentes(ids, ahora);
        Map<Long, ProductoImagen> imagenPrincipal = ids.isEmpty() ? Map.of()
                : imagenes.findByProductoIdInOrderByOrdenAscIdAsc(ids).stream()
                        .collect(Collectors.toMap(i -> i.getProducto().getId(), Function.identity(), (a, b) -> a));

        List<ProductoResumenDto> items = resultado.getContent().stream()
                .map(p -> {
                    Oferta oferta = ofertasVigentes.get(p.getId());
                    ProductoImagen imagen = imagenPrincipal.get(p.getId());
                    return new ProductoResumenDto(
                            p.getId(),
                            p.getSlug(),
                            p.getNombre(),
                            new CategoriaRef(p.getCategoria().getNombre(), p.getCategoria().getSlug()),
                            p.getPrecio(),
                            oferta == null ? null : oferta.getPrecioOferta(),
                            imagen == null ? null : imagenDto(imagen, p),
                            p.isRequiereInstalacion(),
                            p.getStock() > 0,
                            p.getStock());
                })
                .toList();

        return new PageDto<>(items, resultado.getNumber(), resultado.getSize(), resultado.getTotalElements(),
                resultado.getTotalPages());
    }

    public ProductoDetalleDto obtenerProducto(String slug) {
        Producto p = productos.findBySlugAndActivoTrue(slug)
                .filter(producto -> producto.getCategoria().isActiva())
                .orElseThrow(() -> noEncontrado("El producto no existe"));

        Oferta oferta = ofertasVigentes(List.of(p.getId()), clock.instant()).get(p.getId());
        List<ImagenDto> galeria = imagenes.findByProductoIdOrderByOrdenAscIdAsc(p.getId()).stream()
                .map(i -> imagenDto(i, p))
                .toList();

        return new ProductoDetalleDto(
                p.getId(),
                p.getSlug(),
                p.getNombre(),
                p.getSku(),
                p.getDescripcion(),
                new CategoriaRef(p.getCategoria().getNombre(), p.getCategoria().getSlug()),
                p.getPrecio(),
                oferta == null ? null : oferta.getPrecioOferta(),
                oferta == null ? null : oferta.getFechaFin(),
                p.getStock() > 0,
                p.getStock(),
                p.getMaterial(),
                p.getColor(),
                new MedidasDto(p.getAnchoCm(), p.getAltoCm(), p.getProfundidadCm(), p.getPesoKg()),
                p.isRequiereInstalacion(),
                galeria);
    }

    /** Precio de oferta vigente por producto; los que no están en oferta no aparecen. */
    public Map<Long, BigDecimal> preciosDeOferta(List<Long> productoIds, Instant ahora) {
        return ofertasVigentes(productoIds, ahora).entrySet().stream()
                .collect(Collectors.toMap(Map.Entry::getKey, e -> e.getValue().getPrecioOferta()));
    }

    /** Si un producto tiene varias ofertas vigentes, se aplica la de menor precio. */
    private Map<Long, Oferta> ofertasVigentes(List<Long> productoIds, Instant ahora) {
        if (productoIds.isEmpty()) {
            return Map.of();
        }
        return ofertas.findVigentes(productoIds, ahora).stream()
                .collect(Collectors.toMap(o -> o.getProducto().getId(), Function.identity(),
                        (a, b) -> a.getPrecioOferta().compareTo(b.getPrecioOferta()) <= 0 ? a : b));
    }

    private static ImagenDto imagenDto(ProductoImagen imagen, Producto producto) {
        String alt = imagen.getTextoAlt() != null ? imagen.getTextoAlt() : producto.getNombre();
        return new ImagenDto(imagen.getUrl(), alt);
    }

    private static boolean tieneTexto(String valor) {
        return valor != null && !valor.isBlank();
    }

    private static ResponseStatusException noEncontrado(String mensaje) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, mensaje);
    }
}
