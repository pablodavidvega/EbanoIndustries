package com.ebanoindustries.api.pago;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ebanoindustries.api.pago.PagoController.CheckoutDto;
import com.ebanoindustries.api.pedido.PedidoService;
import com.ebanoindustries.api.pedido.PedidoService.ResultadoPago;

/** Intentos de pago (tabla pagos). Un pedido puede tener varios; cada uno con su propia referencia. */
@Service
@Transactional
public class PagoService {

    private static final Logger log = LoggerFactory.getLogger(PagoService.class);
    private static final String CHECKOUT = "https://checkout.wompi.co/p/";
    private static final String MONEDA = "COP";
    private static final int MAX_INTENTOS = 20;
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
            .withZone(ZoneOffset.UTC);

    private static final Map<String, String> ESTADOS = Map.of("PENDING", "PENDIENTE", "APPROVED", "APROBADO",
            "DECLINED", "RECHAZADO", "VOIDED", "ANULADO", "ERROR", "ERROR");

    private record PorPagar(Long id, String estado, BigDecimal total, Instant venceEn) {
    }

    private record Pago(Long id, String estado, BigDecimal monto) {
    }

    private final JdbcClient jdbc;
    private final PedidoService pedidos;
    private final WompiProperties wompi;
    private final Clock clock;
    private final String sitio;

    public PagoService(JdbcClient jdbc, PedidoService pedidos, WompiProperties wompi, Clock clock,
            @Value("${app.sitio-url}") String sitio) {
        this.jdbc = jdbc;
        this.pedidos = pedidos;
        this.wompi = wompi;
        this.clock = clock;
        this.sitio = sitio;
    }

    /** Registra un intento de pago y arma el formulario firmado para el checkout de Wompi. */
    public CheckoutDto iniciar(Long usuarioId, String codigo) {
        if (!wompi.puedeCobrar()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "El pago en línea aún no está disponible. Escríbenos por WhatsApp y te ayudamos");
        }
        PorPagar pedido = jdbc.sql("""
                SELECT id, estado, total, vence_en FROM pedidos
                WHERE codigo = :codigo AND usuario_id = :usuario FOR UPDATE
                """)
                .param("codigo", codigo)
                .param("usuario", usuarioId)
                .query((rs, n) -> new PorPagar(rs.getLong("id"), rs.getString("estado"), rs.getBigDecimal("total"),
                        rs.getTimestamp("vence_en").toInstant()))
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "El pedido no existe"));
        if (!pedido.estado().equals("PENDIENTE_PAGO") || !pedido.venceEn().isAfter(clock.instant())) {
            throw conflicto("Este pedido ya no se puede pagar");
        }
        if (pedidos.tienePagoEnCurso(pedido.id())) {
            throw conflicto("Ya tienes un pago en proceso. Espera la confirmación del banco");
        }
        int intentos = jdbc.sql("SELECT count(*) FROM pagos WHERE pedido_id = :id")
                .param("id", pedido.id()).query(Integer.class).single();
        if (intentos >= MAX_INTENTOS) {
            throw conflicto("Hiciste demasiados intentos de pago. Escríbenos y te ayudamos");
        }

        // Wompi no acepta repetir la referencia de una transacción terminada: cada intento lleva la suya
        String referencia = codigo + "-" + UUID.randomUUID().toString().substring(0, 8);
        long centavos = pedido.total().movePointRight(2).longValueExact();
        String vence = FECHA.format(pedido.venceEn());
        jdbc.sql("INSERT INTO pagos (pedido_id, referencia, monto) VALUES (:pedido, :referencia, :monto)")
                .param("pedido", pedido.id())
                .param("referencia", referencia)
                .param("monto", pedido.total())
                .update();

        Map<String, String> campos = new LinkedHashMap<>();
        campos.put("public-key", wompi.llavePublica());
        campos.put("currency", MONEDA);
        campos.put("amount-in-cents", String.valueOf(centavos));
        campos.put("reference", referencia);
        campos.put("signature:integrity",
                FirmaWompi.integridad(referencia, centavos, MONEDA, vence, wompi.secretoIntegridad()));
        campos.put("redirect-url", sitio + "/checkout/resultado/" + codigo);
        campos.put("expiration-time", vence);
        return new CheckoutDto(CHECKOUT, campos);
    }

    @Transactional(readOnly = true)
    public boolean esDelPedido(String referencia, String codigo) {
        return jdbc.sql("""
                SELECT count(*) FROM pagos g JOIN pedidos p ON p.id = g.pedido_id
                WHERE g.referencia = :referencia AND p.codigo = :codigo
                """)
                .param("referencia", referencia)
                .param("codigo", codigo)
                .query(Integer.class)
                .single() > 0;
    }

    /**
     * Guarda el resultado de una transacción ya verificada (firma del evento o consulta a Wompi).
     * Se puede repetir: el mismo resultado dos veces no cambia nada.
     */
    public void aplicar(TransaccionWompi t) {
        String estado = ESTADOS.get(t.estado());
        Long pedidoId = jdbc.sql("SELECT pedido_id FROM pagos WHERE referencia = :referencia")
                .param("referencia", t.referencia())
                .query(Long.class)
                .optional()
                .orElse(null);
        if (pedidoId == null || estado == null) {
            log.warn("Transacción de Wompi {} sin pago conocido o con estado {}", t.id(), t.estado());
            return;
        }
        // Primero el pedido, como en todos los cambios: webhook y verificación pueden llegar a la vez
        jdbc.sql("SELECT id FROM pedidos WHERE id = :id FOR UPDATE").param("id", pedidoId).query(Long.class).single();
        Pago pago = jdbc.sql("SELECT id, estado, monto FROM pagos WHERE referencia = :referencia")
                .param("referencia", t.referencia())
                .query(Pago.class)
                .single();
        if (!puedePasar(pago.estado(), estado)) {
            return;
        }
        jdbc.sql("""
                UPDATE pagos SET estado = :estado, transaccion_id = :transaccion, metodo = :metodo,
                    respuesta = CAST(:json AS jsonb), actualizado_en = :ahora
                WHERE id = :id
                """)
                .param("estado", estado)
                .param("transaccion", t.id())
                .param("metodo", t.metodo().isEmpty() ? null : t.metodo())
                .param("json", t.json())
                .param("ahora", Timestamp.from(clock.instant()))
                .param("id", pago.id())
                .update();
        if (estado.equals("APROBADO")) {
            aprobar(pago, pedidoId, t);
        }
    }

    private void aprobar(Pago pago, Long pedidoId, TransaccionWompi t) {
        boolean valorCorrecto = t.moneda().equals(MONEDA)
                && t.centavos() == pago.monto().movePointRight(2).longValueExact();
        if (!valorCorrecto) {
            porDevolver(pago.id(), "El valor pagado no coincide con el del pedido: revísalo en Wompi");
            return;
        }
        ResultadoPago resultado = pedidos.recibirPago(pedidoId);
        switch (resultado) {
            case PAGADO, REACTIVADO -> {
            }
            case SIN_STOCK -> porDevolver(pago.id(), "Se pagó después del plazo y ya no había unidades");
            case CANCELADO -> porDevolver(pago.id(), "Se pagó un pedido que ya estaba cancelado");
            case YA_PAGADO -> porDevolver(pago.id(), "Pago repetido: el pedido ya estaba pagado");
        }
    }

    private void porDevolver(Long pagoId, String novedad) {
        log.warn("Pago {} por devolver: {}", pagoId, novedad);
        jdbc.sql("UPDATE pagos SET devolucion = 'PENDIENTE', novedad = :novedad WHERE id = :id")
                .param("novedad", novedad)
                .param("id", pagoId)
                .update();
    }

    /** Los eventos pueden llegar repetidos o en desorden: un pago aprobado solo puede pasar a anulado. */
    private static boolean puedePasar(String actual, String nuevo) {
        return switch (actual) {
            case "PENDIENTE" -> true;
            case "RECHAZADO", "ERROR" -> nuevo.equals("APROBADO");
            case "APROBADO" -> nuevo.equals("ANULADO");
            default -> false;
        };
    }

    private static ResponseStatusException conflicto(String mensaje) {
        return new ResponseStatusException(HttpStatus.CONFLICT, mensaje);
    }
}
