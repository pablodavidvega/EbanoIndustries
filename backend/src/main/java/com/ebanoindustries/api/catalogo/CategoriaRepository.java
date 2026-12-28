package com.ebanoindustries.api.catalogo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoriaRepository extends JpaRepository<Categoria, Long> {

    List<Categoria> findByActivaTrueOrderByOrdenAscNombreAsc();

    Optional<Categoria> findBySlugAndActivaTrue(String slug);
}
