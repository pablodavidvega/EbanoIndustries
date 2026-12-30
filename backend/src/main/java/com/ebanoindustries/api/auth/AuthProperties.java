package com.ebanoindustries.api.auth;

import java.nio.charset.StandardCharsets;
import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Valores de app.auth en application.yml. */
@ConfigurationProperties("app.auth")
public record AuthProperties(String jwtSecret, Duration sessionDuration, boolean cookieSecure) {

    public AuthProperties {
        if (jwtSecret == null || jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("Falta la variable JWT_SECRET (mínimo 32 caracteres). "
                    + "En local usa el perfil dev: ./mvnw spring-boot:run");
        }
    }
}
