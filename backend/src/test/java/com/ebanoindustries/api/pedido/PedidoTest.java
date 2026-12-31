package com.ebanoindustries.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;

import jakarta.servlet.http.Cookie;

/** Pedidos contra PostgreSQL. Cada prueba se revierte al terminar. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class PedidoTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private PedidoService pedidos;

    private Cookie ana;
    private long direccion;
    private long normal;
    private long enOferta;

    @BeforeEach
    void preparar() throws Exception {
        ana = registrar("ana@prueba.test");
        direccion = crearDireccion(ana);
        normal = crearProducto("prueba-normal", 1000, 5);
        enOferta = crearProducto("prueba-oferta", 2000, 5);
        jdbc.update("""
                INSERT INTO ofertas (producto_id, precio_oferta, fecha_inicio, fecha_fin)
                VALUES (?, 1500, now() - interval '1 day', now() + interval '1 day')
                """, enOferta);
    }

    @Test
    void creaElPedidoReservaStockYVaciaElCarrito() throws Exception {
        agregar(ana, normal, 2);
        agregar(ana, enOferta, 1);
        crear(ana, direccion, 3500)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo", matchesPattern("EI-\\d{4}-\\d{6}")))
                .andExpect(jsonPath("$.estado").value("PENDIENTE_PAGO"))
                .andExpect(jsonPath("$.subtotal").value(4000.0))
                .andExpect(jsonPath("$.descuento").value(500.0))
                .andExpect(jsonPath("$.total").value(3500.0))
                .andExpect(jsonPath("$.envio.ciudad").value("Medellín"))
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[1].precioUnitario").value(1500.0))
                .andExpect(jsonPath("$.historial", hasSize(1)));

        assertThat(stock(normal)).isEqualTo(3);
        assertThat(stock(enOferta)).isEqualTo(4);
        mockMvc.perform(get("/api/carrito").cookie(ana)).andExpect(jsonPath("$", hasSize(0)));
        // Repetir la petición (doble clic) no crea otro pedido
        crear(ana, direccion, 3500).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Tu carrito está vacío"));
        mockMvc.perform(get("/api/pedidos").cookie(ana))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].unidades").value(3));
    }

    @Test
    void rechazaUnTotalDistintoAlDelServidor() throws Exception {
        agregar(ana, normal, 1);
        crear(ana, direccion, 1).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("cambiaron")));
    }

    @Test
    void rechazaSinStockOProductoRetirado() throws Exception {
        agregar(ana, normal, 6);
        crear(ana, direccion, 6000).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("Solo quedan 5")));
        jdbc.update("UPDATE productos SET activo = FALSE WHERE id = ?", normal);
        crear(ana, direccion, 6000).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("ya no está disponible")));
    }

    @Test
    void validaLosDatosYLaDireccionPropia() throws Exception {
        agregar(ana, normal, 1);
        mockMvc.perform(json(post("/api/pedidos"), "{\"nombre\":\"\",\"telefono\":\"abc\",\"totalEsperado\":1000}")
                .cookie(ana))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.direccionId").exists())
                .andExpect(jsonPath("$.errores.nombre").exists())
                .andExpect(jsonPath("$.errores.telefono").exists());
        long ajena = crearDireccion(registrar("luis@prueba.test"));
        crear(ana, ajena, 1000).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/pedidos")).andExpect(status().isUnauthorized());
    }

    @Test
    void cancelarDevuelveElStockUnaSolaVez() throws Exception {
        agregar(ana, normal, 2);
        String codigo = codigo(crear(ana, direccion, 2000));
        cancelar(ana, codigo).andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CANCELADO"))
                .andExpect(jsonPath("$.historial", hasSize(2)));
        cancelar(ana, codigo).andExpect(status().isConflict());
        assertThat(stock(normal)).isEqualTo(5);
    }

    @Test
    void unPedidoPagadoNoSeCancelaNiVence() throws Exception {
        agregar(ana, normal, 2);
        String codigo = codigo(crear(ana, direccion, 2000));
        jdbc.update("UPDATE pedidos SET estado = 'PAGADO', vence_en = now() - interval '1 hour' WHERE codigo = ?",
                codigo);
        cancelar(ana, codigo).andExpect(status().isConflict());
        vencerTodos();
        assertThat(estado(codigo)).isEqualTo("PAGADO");
        assertThat(stock(normal)).isEqualTo(3);
    }

    @Test
    void alVencerElPlazoSeCancelaYDevuelveElStock() throws Exception {
        agregar(ana, normal, 2);
        String codigo = codigo(crear(ana, direccion, 2000));
        vencerTodos();
        assertThat(estado(codigo)).isEqualTo("PENDIENTE_PAGO");

        jdbc.update("UPDATE pedidos SET vence_en = now() - interval '1 minute' WHERE codigo = ?", codigo);
        vencerTodos();
        assertThat(estado(codigo)).isEqualTo("CANCELADO");
        assertThat(stock(normal)).isEqualTo(5);
    }

    @Test
    void nadieVeNiCancelaPedidosAjenos() throws Exception {
        agregar(ana, normal, 1);
        String codigo = codigo(crear(ana, direccion, 1000));
        Cookie luis = registrar("luis@prueba.test");
        mockMvc.perform(get("/api/pedidos/" + codigo).cookie(luis)).andExpect(status().isNotFound());
        cancelar(luis, codigo).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/pedidos").cookie(luis)).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void limitaLosPedidosPendientes() throws Exception {
        for (int i = 0; i < PedidoService.MAX_PENDIENTES; i++) {
            agregar(ana, normal, 1);
            crear(ana, direccion, 1000).andExpect(status().isCreated());
        }
        agregar(ana, normal, 1);
        crear(ana, direccion, 1000).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("pendientes de pago")));
    }

    @Test
    void rastreaSinSesionConCodigoYCorreo() throws Exception {
        agregar(ana, normal, 2);
        String codigo = codigo(crear(ana, direccion, 2000));
        rastrear(" " + codigo.toLowerCase() + " ", "ANA@prueba.test")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PENDIENTE_PAGO"))
                .andExpect(jsonPath("$.items[0].cantidad").value(2))
                .andExpect(jsonPath("$.historial", hasSize(1)))
                .andExpect(jsonPath("$.instalacion").isEmpty())
                // Datos privados que no deben salir sin sesión
                .andExpect(jsonPath("$.envio").doesNotExist())
                .andExpect(jsonPath("$.total").doesNotExist());

        jdbc.update("""
                WITH i AS (INSERT INTO instalaciones (pedido_id, estado, fecha_agendada, franja_horaria)
                    SELECT id, 'AGENDADA', DATE '2027-01-15', '8:00 a 12:00' FROM pedidos WHERE codigo = ? RETURNING id)
                INSERT INTO instalacion_historial (instalacion_id, estado) SELECT id, 'AGENDADA' FROM i
                """, codigo);
        rastrear(codigo, "ana@prueba.test")
                .andExpect(jsonPath("$.instalacion.fecha").value("2027-01-15"))
                .andExpect(jsonPath("$.instalacion.historial", hasSize(1)));
    }

    @Test
    void rastreoNoRevelaSiFallaElCodigoOElCorreo() throws Exception {
        agregar(ana, normal, 1);
        String codigo = codigo(crear(ana, direccion, 1000));
        String mensaje = "No encontramos un pedido con ese código y correo";
        rastrear(codigo, "otra@prueba.test").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value(mensaje));
        rastrear("EI-2000-000001", "ana@prueba.test").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value(mensaje));
        rastrear("", "").andExpect(status().isBadRequest());
    }

    private ResultActions rastrear(String codigo, String email) throws Exception {
        return mockMvc.perform(json(post("/api/rastreo"),
                "{\"codigo\":\"%s\",\"email\":\"%s\"}".formatted(codigo, email)));
    }

    private void vencerTodos() {
        while (pedidos.vencerSiguiente()) {
            // hasta que no quede ninguno
        }
    }

    private int stock(long id) {
        return jdbc.queryForObject("SELECT stock FROM productos WHERE id = ?", Integer.class, id);
    }

    private String estado(String codigo) {
        return jdbc.queryForObject("SELECT estado FROM pedidos WHERE codigo = ?", String.class, codigo);
    }

    private long crearProducto(String slug, int precio, int stock) {
        return jdbc.queryForObject("""
                INSERT INTO productos (categoria_id, nombre, slug, sku, precio, stock)
                VALUES ((SELECT min(id) FROM categorias WHERE activa), ?, ?, ?, ?, ?) RETURNING id
                """, Long.class, slug, slug, slug, precio, stock);
    }

    private void agregar(Cookie sesion, long producto, int cantidad) throws Exception {
        mockMvc.perform(json(put("/api/carrito/" + producto), "{\"cantidad\":" + cantidad + "}").cookie(sesion))
                .andExpect(status().isOk());
    }

    private ResultActions crear(Cookie sesion, long direccionId, int total) throws Exception {
        return mockMvc.perform(json(post("/api/pedidos"), """
                {"direccionId":%d,"nombre":"Ana Ruiz","telefono":"300 123 4567","totalEsperado":%d}
                """.formatted(direccionId, total)).cookie(sesion));
    }

    private ResultActions cancelar(Cookie sesion, String codigo) throws Exception {
        return mockMvc.perform(post("/api/pedidos/" + codigo + "/cancelar").cookie(sesion));
    }

    private static String codigo(ResultActions respuesta) throws Exception {
        return JsonPath.read(respuesta.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(),
                "$.codigo");
    }

    private long crearDireccion(Cookie sesion) throws Exception {
        String cuerpo = mockMvc.perform(json(post("/api/cuenta/direcciones"),
                "{\"departamento\":\"Antioquia\",\"ciudad\":\"Medellín\",\"direccion\":\"Calle 1 # 2-3\",\"principal\":false}")
                .cookie(sesion)).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(cuerpo, "$.id")).longValue();
    }

    private Cookie registrar(String email) throws Exception {
        String cuerpo = "{\"nombre\":\"Prueba\",\"email\":\"%s\",\"password\":\"clave-segura-1\",\"aceptaDatos\":true}"
                .formatted(email);
        return mockMvc.perform(json(post("/api/auth/registro"), cuerpo))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getCookie("ebano_sesion");
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder peticion, String cuerpo) {
        return peticion.contentType(MediaType.APPLICATION_JSON).content(cuerpo);
    }
}
