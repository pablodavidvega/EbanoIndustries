package com.ebanoindustries.api.pago;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import tools.jackson.databind.json.JsonMapper;

/** Consulta transacciones en la API de Wompi con la llave privada. */
@Component
@EnableConfigurationProperties(WompiProperties.class)
public class ClienteWompi {

    private static final Logger log = LoggerFactory.getLogger(ClienteWompi.class);

    private final WompiProperties wompi;
    private final JsonMapper json;
    private final RestClient http;

    public ClienteWompi(WompiProperties wompi, JsonMapper json) {
        this.wompi = wompi;
        this.json = json;
        var fabrica = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        fabrica.setReadTimeout(Duration.ofSeconds(10));
        this.http = RestClient.builder().requestFactory(fabrica).build();
    }

    /** Vacío si no hay llave privada, la transacción no existe o Wompi no responde: el webhook la confirmará. */
    Optional<TransaccionWompi> consultar(String transaccionId) {
        if (!wompi.puedeConsultar()) {
            return Optional.empty();
        }
        try {
            String cuerpo = http.get()
                    .uri(wompi.urlApi() + "/transactions/{id}", transaccionId)
                    .headers(h -> h.setBearerAuth(wompi.llavePrivada()))
                    .retrieve()
                    .body(String.class);
            return Optional.of(TransaccionWompi.de(json.readTree(cuerpo).path("data")));
        } catch (RestClientException e) {
            log.warn("No se pudo consultar la transacción {} en Wompi: {}", transaccionId, e.getMessage());
            return Optional.empty();
        }
    }
}
