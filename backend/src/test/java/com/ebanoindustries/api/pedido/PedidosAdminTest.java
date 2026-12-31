package com.ebanoindustries.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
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

/** Panel de pedidos contra PostgreSQL. Cada prueba se revierte al terminar. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class PedidosAdminTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JdbcTemplate jdbc;

    private Cookie ana;
    private Cookie admin;
    private long direccion;
    private long normal;
    private long conInstalacion;

    @BeforeEach
    void preparar() throws Exception {
        ana = registrar("ana@prueba.test");
        direccion = crearDireccion(ana);
        normal = crearProducto("prueba-normal", 1000, 5);
        conInstalacion = crearProducto("prueba-instalacion", 1000, 5);
        jdbc.update("UPDATE productos SET requiere_instalacion = TRUE WHERE id = ?", conInstalacion);
        admin = mockMvc.perform(json(post("/api/auth/login"),
                "{\"email\":\"admin@ebano.local\",\"password\":\"ebano-admin-dev\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getCookie("ebano_sesion");
    }

    @Test
    void soloElAdministradorEntra() throws Exception {
        String codigo = pedir(conInstalacion);
        mockMvc.perform(get("/api/admin/pedidos").cookie(ana)).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/pedidos/" + codigo + "/simular-pago").cookie(ana))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/pedidos")).andExpect(status().isUnauthorized());
    }

    @Test
    void recorreElPedidoCompleto() throws Exception {
        String codigo = pedir(normal);
        ver(codigo).andExpect(jsonPath("$.siguientes", contains("CANCELADO")));
        // Nadie lo marca como pagado a mano
        estado(codigo, "PAGADO", "").andExpect(status().isConflict());
        estado(codigo, "EN_PREPARACION", "").andExpect(status().isConflict());

        pagar(codigo).andExpect(status().isOk())
                .andExpect(jsonPath("$.pedido.estado").value("PAGADO"))
                .andExpect(jsonPath("$.pedido.instalacion").isEmpty());
        pagar(codigo).andExpect(status().isConflict());
        estado(codigo, "EN_PREPARACION", "").andExpect(status().isOk());
        estado(codigo, "DESPACHADO", "Guía 123").andExpect(status().isOk());
        estado(codigo, "CANCELADO", "tarde").andExpect(status().isConflict());
        estado(codigo, "ENTREGADO", "").andExpect(status().isOk())
                .andExpect(jsonPath("$.siguientes", hasSize(0)))
                .andExpect(jsonPath("$.pedido.historial", hasSize(5)))
                .andExpect(jsonPath("$.pedido.historial[3].nota").value("Guía 123"));
        agendar(codigo, "2099-01-15", "Mañana").andExpect(status().isConflict());
    }

    @Test
    void agendaYTerminaLaInstalacion() throws Exception {
        String codigo = pedir(conInstalacion);
        agendar(codigo, "2099-01-15", "Mañana").andExpect(status().isConflict());
        pagar(codigo).andExpect(jsonPath("$.pedido.instalacion.estado").value("PENDIENTE"))
                .andExpect(jsonPath("$.sePuedeAgendar").value(true));
        instalacion(codigo, "INSTALADA").andExpect(status().isConflict());
        agendar(codigo, "2020-01-15", "Mañana").andExpect(status().isBadRequest());

        agendar(codigo, "2099-01-15", "Mañana").andExpect(status().isOk())
                .andExpect(jsonPath("$.pedido.instalacion.fecha").value("2099-01-15"))
                .andExpect(jsonPath("$.tecnico.nombre").value("Luis"))
                .andExpect(jsonPath("$.pedido.instalacion.historial", hasSize(2)));
        // Guardar lo mismo no agrega novedades; cambiar el día sí
        agendar(codigo, "2099-01-15", "Mañana")
                .andExpect(jsonPath("$.pedido.instalacion.historial", hasSize(2)));
        agendar(codigo, "2099-01-16", "Mañana")
                .andExpect(jsonPath("$.pedido.instalacion.historial[2].nota").value("Cambio de fecha"));
        mockMvc.perform(get("/api/admin/instalaciones").cookie(admin))
                .andExpect(jsonPath("$[*].codigo", hasItem(codigo)));

        // El cliente ve la cita, pero no los datos internos
        mockMvc.perform(get("/api/pedidos/" + codigo).cookie(ana))
                .andExpect(jsonPath("$.instalacion.fecha").value("2099-01-16"))
                .andExpect(content().string(not(containsString("Luis"))));

        instalacion(codigo, "EN_CAMINO").andExpect(status().isOk());
        instalacion(codigo, "INSTALADA").andExpect(status().isOk())
                .andExpect(jsonPath("$.sePuedeAgendar").value(false));
    }

    @Test
    void cancelarUnPedidoPagadoExigeMotivoYDevuelveElStock() throws Exception {
        String codigo = pedir(conInstalacion);
        pagar(codigo);
        assertThat(stock(conInstalacion)).isEqualTo(4);
        estado(codigo, "CANCELADO", " ").andExpect(status().isBadRequest());
        estado(codigo, "CANCELADO", "Cliente desistió").andExpect(status().isOk())
                .andExpect(jsonPath("$.pedido.instalacion.estado").value("CANCELADA"))
                .andExpect(jsonPath("$.sePuedeAgendar").value(false));
        assertThat(stock(conInstalacion)).isEqualTo(5);
    }

    @Test
    void buscaYFiltra() throws Exception {
        String codigo = pedir(normal);
        listar(codigo.toLowerCase(), "").andExpect(jsonPath("$.pagina.items", hasSize(1)))
                .andExpect(jsonPath("$.pagina.items[0].cliente").value("Prueba"))
                .andExpect(jsonPath("$.conteos.PENDIENTE_PAGO", greaterThan(0)));
        listar("ANA@prueba", "PENDIENTE_PAGO").andExpect(jsonPath("$.pagina.total").value(1));
        listar("ana@prueba", "ENTREGADO").andExpect(jsonPath("$.pagina.total").value(0));
        // % se busca como texto, no como comodín
        listar("%", "").andExpect(jsonPath("$.pagina.total").value(0));
    }

    private String pedir(long producto) throws Exception {
        agregar(ana, producto, 1);
        return codigo(crear(ana, direccion, 1000));
    }

    private ResultActions ver(String codigo) throws Exception {
        return mockMvc.perform(get("/api/admin/pedidos/" + codigo).cookie(admin));
    }

    private ResultActions listar(String q, String estado) throws Exception {
        return mockMvc.perform(get("/api/admin/pedidos").param("q", q).param("estado", estado).cookie(admin));
    }

    private ResultActions pagar(String codigo) throws Exception {
        return mockMvc.perform(post("/api/admin/pedidos/" + codigo + "/simular-pago").cookie(admin));
    }

    private ResultActions estado(String codigo, String estado, String nota) throws Exception {
        return mockMvc.perform(json(post("/api/admin/pedidos/" + codigo + "/estado"),
                "{\"estado\":\"%s\",\"nota\":\"%s\"}".formatted(estado, nota)).cookie(admin));
    }

    private ResultActions instalacion(String codigo, String estado) throws Exception {
        return mockMvc.perform(json(post("/api/admin/pedidos/" + codigo + "/instalacion/estado"),
                "{\"estado\":\"%s\"}".formatted(estado)).cookie(admin));
    }

    private ResultActions agendar(String codigo, String fecha, String franja) throws Exception {
        return mockMvc.perform(json(put("/api/admin/pedidos/" + codigo + "/instalacion"),
                "{\"fecha\":\"%s\",\"franja\":\"%s\",\"tecnicoNombre\":\"Luis\"}".formatted(fecha, franja))
                .cookie(admin));
    }

    private int stock(long id) {
        return jdbc.queryForObject("SELECT stock FROM productos WHERE id = ?", Integer.class, id);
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
