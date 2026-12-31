package com.ebanoindustries.api.pago;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.ebanoindustries.api.auth.SesionUsuario;
import com.ebanoindustries.api.pedido.PedidoDtos.PedidoDto;
import com.ebanoindustries.api.pedido.PedidoService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Pago con Wompi: abrir el checkout, verificar el resultado y recibir los eventos. */
@RestController
@RequestMapping("/api")
public class PagoController {

    private static final Logger log = LoggerFactory.getLogger(PagoController.class);

    /** Formulario que el navegador envía a `url` (GET) para abrir el checkout de Wompi. */
    public record CheckoutDto(String url, Map<String, String> campos) {
    }

    public record VerificarRequest(@NotNull @Pattern(regexp = "[A-Za-z0-9_-]{1,80}") String transaccionId) {
    }

    private final PagoService pagos;
    private final PedidoService pedidos;
    private final ClienteWompi cliente;
    private final WompiProperties wompi;
    private final JsonMapper json;

    public PagoController(PagoService pagos, PedidoService pedidos, ClienteWompi cliente, WompiProperties wompi,
            JsonMapper json) {
        this.pagos = pagos;
        this.pedidos = pedidos;
        this.cliente = cliente;
        this.wompi = wompi;
        this.json = json;
    }

    @PostMapping("/pedidos/{codigo}/pago")
    public CheckoutDto iniciar(@AuthenticationPrincipal SesionUsuario sesion, @PathVariable String codigo) {
        return pagos.iniciar(sesion.id(), codigo);
    }

    /**
     * Al volver de Wompi. El navegador solo dice qué transacción revisar: el resultado se le pregunta
     * a Wompi de servidor a servidor.
     */
    @PostMapping("/pedidos/{codigo}/pago/verificar")
    public PedidoDto verificar(@AuthenticationPrincipal SesionUsuario sesion, @PathVariable String codigo,
            @Valid @RequestBody VerificarRequest datos) {
        pedidos.obtener(sesion.id(), codigo); // 404 si el pedido no es suyo
        cliente.consultar(datos.transaccionId())
                .filter(t -> pagos.esDelPedido(t.referencia(), codigo))
                .ifPresent(pagos::aplicar);
        return pedidos.obtener(sesion.id(), codigo);
    }

    /**
     * Webhook de Wompi. Es público, así que solo cuenta la firma. Con una respuesta distinta de 200,
     * Wompi reintenta hasta 3 veces en 24 horas.
     */
    @PostMapping("/pagos/wompi/eventos")
    public void evento(@RequestBody String cuerpo) {
        if (!wompi.puedeRecibirEventos()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        }
        JsonNode evento;
        try {
            evento = json.readTree(cuerpo);
        } catch (JacksonException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        if (!FirmaWompi.eventoValido(evento, wompi.secretoEventos())) {
            log.warn("Evento de Wompi rechazado: la firma no coincide");
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        if (evento.path("event").asString("").equals("transaction.updated")) {
            pagos.aplicar(TransaccionWompi.de(evento.path("data").path("transaction")));
        }
    }
}
