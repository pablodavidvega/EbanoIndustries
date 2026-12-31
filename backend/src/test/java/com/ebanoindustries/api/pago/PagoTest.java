package com.ebanoindustries.api.pago;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import com.ebanoindustries.api.pedido.PedidoService;
import com.jayway.jsonpath.JsonPath;

import jakarta.servlet.http.Cookie;

/** Pagos con llaves inventadas: las firmas son reales, pero nunca se llama a Wompi. */
@SpringBootTest(properties = {
        "wompi.llave-publica=pub_test_0123456789abcdef",
        "wompi.llave-privada=",
        "wompi.secreto-integridad=" + PagoTest.INTEGRIDAD,
        "wompi.secreto-eventos=" + PagoTest.EVENTOS })
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class PagoTest {

    static final String INTEGRIDAD = "test_integrity_0123456789abcdef";
    static final String EVENTOS = "test_events_0123456789abcdef";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private PedidoService pedidos;
    @MockitoBean
    private ClienteWompi cliente;

    private Cookie ana;
    private Cookie admin;
    private long producto;
    private String codigo;

    @BeforeEach
    void pedidoDeDosUnidades() throws Exception {
        when(cliente.consultar(any())).thenReturn(Optional.empty());
        admin = mockMvc.perform(json(post("/api/auth/login"),
                "{\"email\":\"admin@ebano.local\",\"password\":\"ebano-admin-dev\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getCookie("ebano_sesion");
        ana = registrar("ana@prueba.test");
        producto = jdbc.queryForObject("""
                INSERT INTO productos (categoria_id, nombre, slug, sku, precio, stock)
                VALUES ((SELECT min(id) FROM categorias WHERE activa), 'P', 'prueba-pago', 'prueba-pago', 1000, 5)
                RETURNING id
                """, Long.class);
        String direccion = mockMvc.perform(json(post("/api/cuenta/direcciones"),
                "{\"departamento\":\"Antioquia\",\"ciudad\":\"Medellín\",\"direccion\":\"Calle 1\",\"principal\":true}")
                .cookie(ana)).andReturn().getResponse().getContentAsString();
        mockMvc.perform(json(put("/api/carrito/" + producto), "{\"cantidad\":2}").cookie(ana));
        String pedido = mockMvc.perform(json(post("/api/pedidos"),
                "{\"direccionId\":%d,\"nombre\":\"Ana\",\"telefono\":\"3001234567\",\"totalEsperado\":2000}"
                        .formatted(((Number) JsonPath.read(direccion, "$.id")).longValue()))
                .cookie(ana)).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        codigo = JsonPath.read(pedido, "$.codigo");
    }

    @Test
    void lasFirmasSiguenLaDocumentacionDeWompi() {
        assertThat(FirmaWompi.integridad("sk8-438k4-xmxm392-sn2m", 2490000, "COP", "",
                "prod_integrity_Z5mMke9x0k8gpErbDqwrJXMqsI6SFli6"))
                .isEqualTo("37c8407747e595535433ef8f6a811d853cd943046624a0ec04662b17bbf33bf5");
        // El hash que publica Wompi para este evento no corresponde a su propia cadena de ejemplo:
        // este es el de esa misma cadena, calculado aparte con sha256sum
        var evento = tools.jackson.databind.json.JsonMapper.shared().readTree("""
                {"data":{"transaction":{"id":"1234-1610641025-49201","status":"APPROVED","amount_in_cents":4490000}},
                 "signature":{"properties":["transaction.id","transaction.status","transaction.amount_in_cents"],
                 "checksum":"5A18EC5E8FDB7DF463E9F94774CBA8F583BA21BD04A09CEFF2EA68A4BC0AEFBE"},"timestamp":1530291411}
                """);
        assertThat(FirmaWompi.eventoValido(evento, "prod_events_OcHnIzeBl5socpwByQ4hA52Em3USQ93Z")).isTrue();
        assertThat(FirmaWompi.eventoValido(evento, "prod_events_otro")).isFalse();
    }

    @Test
    void armaElCheckoutFirmado() throws Exception {
        Map<String, String> campos = iniciar();
        String vence = campos.get("expiration-time");
        assertThat(vence).matches("\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\d\\.\\d{3}Z");
        assertThat(campos.get("amount-in-cents")).isEqualTo("200000");
        assertThat(campos.get("redirect-url")).endsWith("/checkout/resultado/" + codigo);
        assertThat(campos.get("signature:integrity")).isEqualTo(
                FirmaWompi.sha256(campos.get("reference") + "200000COP" + vence + INTEGRIDAD));
        assertThat(campos.toString()).doesNotContain(INTEGRIDAD);
        // Cada intento lleva otra referencia
        assertThat(iniciar().get("reference")).isNotEqualTo(campos.get("reference"));

        Cookie luis = registrar("luis@prueba.test");
        mockMvc.perform(post("/api/pedidos/" + codigo + "/pago").cookie(luis)).andExpect(status().isNotFound());
    }

    @Test
    void elEventoAprobadoPagaElPedidoUnaSolaVez() throws Exception {
        String referencia = iniciar().get("reference");
        evento(referencia, "t1", "APPROVED", 200000).andExpect(status().isOk());
        evento(referencia, "t1", "APPROVED", 200000).andExpect(status().isOk());
        evento(referencia, "t1", "DECLINED", 200000).andExpect(status().isOk());
        ver().andExpect(jsonPath("$.estado").value("PAGADO"))
                .andExpect(jsonPath("$.pago").value("APROBADO"))
                .andExpect(jsonPath("$.historial", hasSize(2)));
        verAdmin().andExpect(jsonPath("$.pagos", hasSize(1)))
                .andExpect(jsonPath("$.pagos[0].devolucion").isEmpty());
        mockMvc.perform(post("/api/pedidos/" + codigo + "/pago").cookie(ana)).andExpect(status().isConflict());
    }

    @Test
    void rechazaEventosSinFirmaValida() throws Exception {
        String referencia = iniciar().get("reference");
        String valido = cuerpo(referencia, "t1", "DECLINED", 200000, EVENTOS);
        enviar(valido.replace("DECLINED", "APPROVED")).andExpect(status().isForbidden());
        enviar(cuerpo(referencia, "t1", "APPROVED", 200000, "")).andExpect(status().isForbidden());
        // Firma correcta, pero que no cubre el estado ni el valor
        enviar("""
                {"event":"transaction.updated","data":{"transaction":{"reference":"%s","status":"APPROVED"}},
                 "signature":{"properties":[],"checksum":"%s"},"timestamp":1}
                """.formatted(referencia, FirmaWompi.sha256("1" + EVENTOS))).andExpect(status().isForbidden());
        enviar("no es json").andExpect(status().isBadRequest());
        ver().andExpect(jsonPath("$.estado").value("PENDIENTE_PAGO"));
    }

    @Test
    void unPagoRechazadoPermiteIntentarDeNuevo() throws Exception {
        evento(iniciar().get("reference"), "t1", "DECLINED", 200000);
        ver().andExpect(jsonPath("$.estado").value("PENDIENTE_PAGO")).andExpect(jsonPath("$.pago").value("RECHAZADO"));
        evento(iniciar().get("reference"), "t2", "APPROVED", 200000);
        ver().andExpect(jsonPath("$.estado").value("PAGADO"));
    }

    @Test
    void unValorDistintoNoPagaElPedido() throws Exception {
        evento(iniciar().get("reference"), "t1", "APPROVED", 100);
        ver().andExpect(jsonPath("$.estado").value("PENDIENTE_PAGO"));
        verAdmin().andExpect(jsonPath("$.pagos[0].devolucion").value("PENDIENTE"))
                .andExpect(jsonPath("$.pagos[0].novedad", containsString("no coincide")));
    }

    @Test
    void unPagoTardioReactivaElPedidoSiHayStock() throws Exception {
        String referencia = iniciar().get("reference");
        vencer("2 hours");
        assertThat(stock()).isEqualTo(5);
        evento(referencia, "t1", "APPROVED", 200000);
        ver().andExpect(jsonPath("$.estado").value("PAGADO"));
        assertThat(stock()).isEqualTo(3);
    }

    @Test
    void unPagoTardioSinStockQuedaPorDevolver() throws Exception {
        String referencia = iniciar().get("reference");
        vencer("2 hours");
        jdbc.update("UPDATE productos SET stock = 1 WHERE id = ?", producto);
        evento(referencia, "t1", "APPROVED", 200000);
        ver().andExpect(jsonPath("$.estado").value("CANCELADO"))
                .andExpect(jsonPath("$.historial[2].nota", containsString("devolveremos")));
        assertThat(stock()).isEqualTo(1);

        mockMvc.perform(get("/api/admin/pedidos").param("porDevolver", "true").cookie(admin))
                .andExpect(jsonPath("$.pagina.items[*].codigo", hasItem(codigo)));
        Long pago = jdbc.queryForObject("SELECT id FROM pagos WHERE referencia = ?", Long.class, referencia);
        String ruta = "/api/admin/pedidos/" + codigo + "/pagos/" + pago + "/devuelto";
        mockMvc.perform(post(ruta).cookie(ana)).andExpect(status().isForbidden());
        mockMvc.perform(post(ruta).cookie(admin)).andExpect(jsonPath("$.pagos[0].devolucion").value("HECHA"));
        mockMvc.perform(post(ruta).cookie(admin)).andExpect(status().isConflict());
    }

    @Test
    void noSeReactivaLoQueCanceloElCliente() throws Exception {
        String referencia = iniciar().get("reference");
        mockMvc.perform(post("/api/pedidos/" + codigo + "/cancelar").cookie(ana)).andExpect(status().isOk());
        evento(referencia, "t1", "APPROVED", 200000);
        ver().andExpect(jsonPath("$.estado").value("CANCELADO"));
        verAdmin().andExpect(jsonPath("$.pagos[0].devolucion").value("PENDIENTE"));
    }

    @Test
    void unSegundoPagoDelMismoPedidoQuedaPorDevolver() throws Exception {
        String primera = iniciar().get("reference");
        String segunda = iniciar().get("reference");
        evento(primera, "t1", "APPROVED", 200000);
        evento(segunda, "t2", "APPROVED", 200000);
        verAdmin().andExpect(jsonPath("$.pagos[0].devolucion").isEmpty())
                .andExpect(jsonPath("$.pagos[1].devolucion").value("PENDIENTE"));
    }

    @Test
    void cancelarUnPedidoPagadoLoMarcaPorDevolver() throws Exception {
        evento(iniciar().get("reference"), "t1", "APPROVED", 200000);
        mockMvc.perform(json(post("/api/admin/pedidos/" + codigo + "/estado"),
                "{\"estado\":\"CANCELADO\",\"nota\":\"Desistió\"}").cookie(admin))
                .andExpect(jsonPath("$.pagos[0].devolucion").value("PENDIENTE"));
    }

    @Test
    void unPagoEnCursoDaProrrogaYEvitaDobleCobro() throws Exception {
        evento(iniciar().get("reference"), "t1", "PENDING", 200000);
        mockMvc.perform(post("/api/pedidos/" + codigo + "/pago").cookie(ana)).andExpect(status().isConflict());
        mockMvc.perform(post("/api/pedidos/" + codigo + "/cancelar").cookie(ana)).andExpect(status().isConflict());
        vencer("10 minutes");
        ver().andExpect(jsonPath("$.estado").value("PENDIENTE_PAGO"));
        vencer("31 minutes");
        ver().andExpect(jsonPath("$.estado").value("CANCELADO"));
    }

    @Test
    void verificarPreguntaAWompiYNoAlNavegador() throws Exception {
        String referencia = iniciar().get("reference");
        verificar("t1").andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("PENDIENTE_PAGO"));

        // Una transacción aprobada de otra referencia no sirve
        when(cliente.consultar("ajena")).thenReturn(Optional.of(transaccion("otra-ref", "ajena")));
        verificar("ajena").andExpect(jsonPath("$.estado").value("PENDIENTE_PAGO"));

        when(cliente.consultar("t1")).thenReturn(Optional.of(transaccion(referencia, "t1")));
        verificar("t1").andExpect(jsonPath("$.estado").value("PAGADO"));
        verificar("../merchants").andExpect(status().isBadRequest());
    }

    private static TransaccionWompi transaccion(String referencia, String id) {
        return new TransaccionWompi(id, referencia, "APPROVED", 200000, "COP", "PSE", "{}");
    }

    private Map<String, String> iniciar() throws Exception {
        return JsonPath.read(mockMvc.perform(post("/api/pedidos/" + codigo + "/pago").cookie(ana))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.campos");
    }

    private ResultActions verificar(String id) throws Exception {
        return mockMvc.perform(json(post("/api/pedidos/" + codigo + "/pago/verificar"),
                "{\"transaccionId\":\"" + id + "\"}").cookie(ana));
    }

    private ResultActions evento(String referencia, String id, String estado, long centavos) throws Exception {
        return enviar(cuerpo(referencia, id, estado, centavos, EVENTOS));
    }

    private ResultActions enviar(String cuerpo) throws Exception {
        return mockMvc.perform(json(post("/api/pagos/wompi/eventos"), cuerpo));
    }

    private static String cuerpo(String referencia, String id, String estado, long centavos, String secreto) {
        return """
                {"event":"transaction.updated","data":{"transaction":{"id":"%s","amount_in_cents":%d,"reference":"%s",
                 "currency":"COP","payment_method_type":"PSE","status":"%s"}},"environment":"test",
                 "signature":{"properties":["transaction.id","transaction.status","transaction.amount_in_cents"],
                 "checksum":"%s"},"timestamp":1530291411}
                """.formatted(id, centavos, referencia, estado,
                FirmaWompi.sha256(id + estado + centavos + "1530291411" + secreto));
    }

    private ResultActions ver() throws Exception {
        return mockMvc.perform(get("/api/pedidos/" + codigo).cookie(ana));
    }

    private ResultActions verAdmin() throws Exception {
        return mockMvc.perform(get("/api/admin/pedidos/" + codigo).cookie(admin));
    }

    /** Deja el plazo vencido hace `tiempo` y corre la tarea de vencimiento. */
    private void vencer(String tiempo) {
        jdbc.update("UPDATE pedidos SET vence_en = now() - CAST(? AS interval) WHERE codigo = ?", tiempo, codigo);
        while (pedidos.vencerSiguiente()) {
            // hasta que no quede ninguno
        }
    }

    private int stock() {
        return jdbc.queryForObject("SELECT stock FROM productos WHERE id = ?", Integer.class, producto);
    }

    private Cookie registrar(String email) throws Exception {
        return mockMvc.perform(json(post("/api/auth/registro"),
                "{\"nombre\":\"Prueba\",\"email\":\"%s\",\"password\":\"clave-segura-1\",\"aceptaDatos\":true}"
                        .formatted(email)))
                .andExpect(status().isCreated()).andReturn().getResponse().getCookie("ebano_sesion");
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder peticion, String cuerpo) {
        return peticion.contentType(MediaType.APPLICATION_JSON).content(cuerpo);
    }
}
