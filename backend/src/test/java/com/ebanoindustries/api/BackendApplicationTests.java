package com.ebanoindustries.api;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/**
 * Levanta el contexto completo y aplica las migraciones de Flyway.
 * Requiere la base local: docker compose up -d
 */
@SpringBootTest(properties = "app.auth.jwt-secret=clave-solo-para-pruebas-de-32-caracteres")
class BackendApplicationTests {

    @Test
    void contextLoads() {
    }
}
