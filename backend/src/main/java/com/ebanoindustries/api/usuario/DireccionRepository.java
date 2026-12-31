package com.ebanoindustries.api.usuario;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DireccionRepository extends JpaRepository<Direccion, Long> {

    /** La principal primero y luego en el orden en que se crearon. */
    List<Direccion> findByUsuarioIdOrderByPrincipalDescIdAsc(Long usuarioId);

    Optional<Direccion> findByIdAndUsuarioId(Long id, Long usuarioId);
}
