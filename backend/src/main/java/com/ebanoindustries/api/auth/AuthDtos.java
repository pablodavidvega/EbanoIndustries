package com.ebanoindustries.api.auth;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Datos que entran a /api/auth. */
public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegistroRequest(
            @NotBlank(message = "Escribe tu nombre") @Size(max = 120, message = "Máximo 120 caracteres") String nombre,
            @NotBlank(message = "Escribe tu correo") @Email(message = "Escribe un correo válido") @Size(max = 255, message = "Máximo 255 caracteres") String email,
            @NotNull(message = "Escribe una contraseña") @Size(min = 8, max = 64, message = "Usa entre 8 y 64 caracteres") String password,
            @AssertTrue(message = "Debes autorizar el tratamiento de tus datos") boolean aceptaDatos) {
    }

    public record LoginRequest(
            @NotBlank(message = "Escribe tu correo") String email,
            @NotBlank(message = "Escribe tu contraseña") String password) {
    }
}
