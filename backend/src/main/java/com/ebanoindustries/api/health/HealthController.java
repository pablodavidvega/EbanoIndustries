package com.ebanoindustries.api.health;

import java.time.Instant;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoint simple para verificar que la API está arriba.
 * El estado detallado (incluida la base de datos) está en /actuator/health.
 */
@RestController
@RequestMapping("/api/health")
public class HealthController {

    public record HealthResponse(String status, String service, Instant timestamp) {
    }

    @GetMapping
    public HealthResponse health() {
        return new HealthResponse("UP", "ebano-api", Instant.now());
    }
}
