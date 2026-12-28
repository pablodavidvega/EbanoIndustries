package com.ebanoindustries.api.catalogo;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OfertaRepository extends JpaRepository<Oferta, Long> {

    @Query("""
            select o from Oferta o
            where o.producto.id in :productoIds
              and o.activa = true
              and o.fechaInicio <= :ahora and o.fechaFin > :ahora
            """)
    List<Oferta> findVigentes(@Param("productoIds") Collection<Long> productoIds, @Param("ahora") Instant ahora);
}
