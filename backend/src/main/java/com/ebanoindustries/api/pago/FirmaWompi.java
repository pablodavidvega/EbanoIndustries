package com.ebanoindustries.api.pago;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Set;
import java.util.HashSet;

import tools.jackson.databind.JsonNode;

/** Firmas SHA-256 de Wompi. https://docs.wompi.co/docs/colombia/widget-checkout-web/ y /eventos/ */
final class FirmaWompi {

    /** Sin estos datos firmados, el evento no prueba que el pago se aprobó por ese valor. */
    private static final Set<String> OBLIGATORIAS = Set.of("transaction.id", "transaction.status",
            "transaction.amount_in_cents");

    private FirmaWompi() {
    }

    static String integridad(String referencia, long centavos, String moneda, String vence, String secreto) {
        return sha256(referencia + centavos + moneda + vence + secreto);
    }

    /** true si el evento lo envió Wompi: valores de `signature.properties` + timestamp + secreto. */
    static boolean eventoValido(JsonNode evento, String secreto) {
        StringBuilder texto = new StringBuilder();
        Set<String> firmadas = new HashSet<>();
        for (JsonNode propiedad : evento.path("signature").path("properties")) {
            String ruta = propiedad.asString("");
            firmadas.add(ruta);
            texto.append(evento.path("data").at("/" + ruta.replace('.', '/')).asString(""));
        }
        texto.append(evento.path("timestamp").asString("")).append(secreto);
        String recibida = evento.path("signature").path("checksum").asString("").toLowerCase(Locale.ROOT);
        return firmadas.containsAll(OBLIGATORIAS) && MessageDigest.isEqual(
                sha256(texto.toString()).getBytes(StandardCharsets.UTF_8), recibida.getBytes(StandardCharsets.UTF_8));
    }

    static String sha256(String texto) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(texto.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
