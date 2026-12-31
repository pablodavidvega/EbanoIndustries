package com.ebanoindustries.api.pago;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Llaves de Wompi. El ambiente (pruebas o producción) lo define el prefijo de la llave pública. */
@ConfigurationProperties("wompi")
public record WompiProperties(
        @DefaultValue("") String llavePublica,
        @DefaultValue("") String llavePrivada,
        @DefaultValue("") String secretoIntegridad,
        @DefaultValue("") String secretoEventos) {

    /** Los prefijos solos ("pub_test_") son los del archivo de ejemplo: cuentan como vacíos. */
    private static boolean tiene(String llave) {
        return llave.length() > "test_integrity_".length();
    }

    boolean puedeCobrar() {
        return tiene(llavePublica) && tiene(secretoIntegridad);
    }

    boolean puedeConsultar() {
        return tiene(llavePrivada);
    }

    boolean puedeRecibirEventos() {
        return tiene(secretoEventos);
    }

    String urlApi() {
        return llavePublica.startsWith("pub_prod_") ? "https://production.wompi.co/v1" : "https://sandbox.wompi.co/v1";
    }

    /** Un record imprime sus campos: se evita que las llaves terminen en los registros. */
    @Override
    public String toString() {
        return "WompiProperties[***]";
    }
}
