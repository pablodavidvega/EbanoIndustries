package com.ebanoindustries.api.catalogo;

import org.springframework.data.domain.Sort;

/** Ordenamientos disponibles en el listado (parámetro ?orden=). */
public enum OrdenProductos {

    RELEVANCIA("relevancia", Sort.by(Sort.Order.desc("destacado"), Sort.Order.desc("creadoEn"))),
    PRECIO_ASC("precio-asc", Sort.by(Sort.Order.asc("precio"))),
    PRECIO_DESC("precio-desc", Sort.by(Sort.Order.desc("precio"))),
    NUEVOS("nuevos", Sort.by(Sort.Order.desc("creadoEn"))),
    NOMBRE("nombre", Sort.by(Sort.Order.asc("nombre")));

    private final String valor;
    private final Sort sort;

    OrdenProductos(String valor, Sort sort) {
        this.valor = valor;
        // El id al final garantiza un orden estable entre páginas
        this.sort = sort.and(Sort.by(Sort.Order.asc("id")));
    }

    public Sort sort() {
        return sort;
    }

    public static OrdenProductos desde(String valor) {
        if (valor == null) {
            return RELEVANCIA;
        }
        for (OrdenProductos orden : values()) {
            if (orden.valor.equalsIgnoreCase(valor)) {
                return orden;
            }
        }
        return RELEVANCIA;
    }
}
