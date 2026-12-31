package com.ebanoindustries.api.pago;

import tools.jackson.databind.JsonNode;

/** Datos de una transacción que se usan para actualizar el pago. `json` se guarda para auditoría. */
record TransaccionWompi(String id, String referencia, String estado, long centavos, String moneda, String metodo,
        String json) {

    static TransaccionWompi de(JsonNode t) {
        return new TransaccionWompi(t.path("id").asString(""), t.path("reference").asString(""),
                t.path("status").asString(""), t.path("amount_in_cents").asLong(0), t.path("currency").asString(""),
                t.path("payment_method_type").asString(""), t.toString());
    }
}
