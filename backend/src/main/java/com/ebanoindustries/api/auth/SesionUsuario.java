package com.ebanoindustries.api.auth;

/** Usuario de la petición actual. Se recibe con @AuthenticationPrincipal. */
public record SesionUsuario(Long id, String email) {
}
