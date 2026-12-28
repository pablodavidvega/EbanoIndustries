package com.ebanoindustries.api.catalogo;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductoImagenRepository extends JpaRepository<ProductoImagen, Long> {

    List<ProductoImagen> findByProductoIdOrderByOrdenAscIdAsc(Long productoId);

    List<ProductoImagen> findByProductoIdInOrderByOrdenAscIdAsc(Collection<Long> productoIds);
}
