package com.ebanoindustries.api.catalogo;

import java.time.Instant;
import java.util.Arrays;
import java.util.Collection;
import java.util.Locale;

import org.springframework.data.jpa.domain.Specification;

import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Subquery;

/** Filtros del listado de productos, combinables entre sí. */
final class ProductoSpecs {

    private ProductoSpecs() {
    }

    /** Producto activo dentro de una categoría activa. */
    static Specification<Producto> visible() {
        return (root, query, cb) -> {
            Join<Producto, Categoria> categoria = root.join("categoria");
            return cb.and(cb.isTrue(root.get("activo")), cb.isTrue(categoria.get("activa")));
        };
    }

    static Specification<Producto> conIds(Collection<Long> ids) {
        return (root, query, cb) -> root.get("id").in(ids);
    }

    /** Productos de la categoría o de sus subcategorías. */
    static Specification<Producto> deCategoria(String slug) {
        return (root, query, cb) -> {
            Join<Producto, Categoria> categoria = root.join("categoria");
            Join<Categoria, Categoria> padre = categoria.join("padre", JoinType.LEFT);
            return cb.or(cb.equal(categoria.get("slug"), slug), cb.equal(padre.get("slug"), slug));
        };
    }

    /**
     * Búsqueda por palabras: cada palabra debe aparecer en el nombre, la descripción,
     * el material o la categoría. Ignora mayúsculas y tildes (función f_unaccent, migración V2).
     */
    static Specification<Producto> busqueda(String texto) {
        String[] palabras = Arrays.stream(texto.trim().toLowerCase(Locale.ROOT).split("\\s+"))
                .filter(p -> !p.isBlank())
                .limit(6)
                .toArray(String[]::new);

        return (root, query, cb) -> {
            Join<Producto, Categoria> categoria = root.join("categoria");
            Predicate[] porPalabra = new Predicate[palabras.length];

            for (int i = 0; i < palabras.length; i++) {
                Expression<String> patron = cb.function("f_unaccent", String.class,
                        cb.literal("%" + escaparLike(palabras[i]) + "%"));
                porPalabra[i] = cb.or(
                        cb.like(sinTildes(cb, root.get("nombre")), patron, '\\'),
                        cb.like(sinTildes(cb, root.get("descripcion")), patron, '\\'),
                        cb.like(sinTildes(cb, root.get("material")), patron, '\\'),
                        cb.like(sinTildes(cb, categoria.get("nombre")), patron, '\\'));
            }
            return cb.and(porPalabra);
        };
    }

    /** Productos con al menos una oferta vigente en el instante dado. */
    static Specification<Producto> enOferta(Instant ahora) {
        return (root, query, cb) -> {
            Subquery<Long> sub = query.subquery(Long.class);
            var oferta = sub.from(Oferta.class);
            sub.select(oferta.get("id")).where(
                    cb.equal(oferta.get("producto"), root),
                    cb.isTrue(oferta.get("activa")),
                    cb.lessThanOrEqualTo(oferta.get("fechaInicio"), ahora),
                    cb.greaterThan(oferta.get("fechaFin"), ahora));
            return cb.exists(sub);
        };
    }

    private static Expression<String> sinTildes(jakarta.persistence.criteria.CriteriaBuilder cb,
            Expression<String> campo) {
        return cb.function("f_unaccent", String.class, cb.lower(campo));
    }

    private static String escaparLike(String valor) {
        return valor.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
