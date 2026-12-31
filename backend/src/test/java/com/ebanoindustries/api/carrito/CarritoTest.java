package com.ebanoindustries.api.carrito;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import jakarta.servlet.http.Cookie;

/** Carrito con sesión contra PostgreSQL. Cada prueba se revierte al terminar. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class CarritoTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JdbcTemplate jdbc;

    private Cookie ana;
    private long sofa;
    private long mesa;

    @BeforeEach
    void preparar() throws Exception {
        ana = registrar("ana@prueba.test");
        sofa = producto("sofa-milan-3-puestos");
        mesa = producto("mesa-centro-ebano");
    }

    @Test
    void exigeSesion() throws Exception {
        mockMvc.perform(get("/api/carrito")).andExpect(status().isUnauthorized());
        mockMvc.perform(json(post("/api/carrito/unir"), "{\"items\":[]}")).andExpect(status().isUnauthorized());
    }

    @Test
    void agregaCambiaYQuita() throws Exception {
        guardar(ana, sofa, 2).andExpect(status().isOk());
        guardar(ana, mesa, 1);
        guardar(ana, sofa, 1).andExpect(content().json(items(sofa, 1, mesa, 1), JsonCompareMode.STRICT));

        mockMvc.perform(delete("/api/carrito/" + sofa).cookie(ana))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(mesa));
    }

    @Test
    void unirDejaLaCantidadMayorYSePuedeRepetir() throws Exception {
        guardar(ana, sofa, 3);
        for (int i = 0; i < 2; i++) {
            unir(items(sofa, 1, mesa, 2))
                    .andExpect(status().isOk())
                    .andExpect(content().json(items(sofa, 3, mesa, 2), JsonCompareMode.STRICT));
        }
        unir(items(sofa, 5)).andExpect(jsonPath("$[0].cantidad").value(5));
    }

    @Test
    void unirOmiteProductosInexistentesEInactivos() throws Exception {
        jdbc.update("UPDATE productos SET activo = FALSE WHERE id = ?", mesa);
        unir(items(999999999L, 1, mesa, 1, sofa, 1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(sofa));
        guardar(ana, mesa, 1).andExpect(status().isNotFound());
    }

    @Test
    void validaLaCantidad() throws Exception {
        guardar(ana, sofa, 0).andExpect(status().isBadRequest());
        guardar(ana, sofa, 1000).andExpect(status().isBadRequest());
        unir(items(sofa, -1)).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/carrito").cookie(ana)).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void respetaElMaximoDeProductos() throws Exception {
        jdbc.update("""
                INSERT INTO productos (categoria_id, nombre, slug, sku, precio, stock)
                SELECT (SELECT min(id) FROM categorias), 'P' || n, 'prueba-' || n, 'PRUEBA-' || n, 1000, 5
                FROM generate_series(1, ?) n
                """, CarritoDtos.MAX_PRODUCTOS);
        jdbc.update("""
                INSERT INTO carrito_items (usuario_id, producto_id, cantidad)
                SELECT (SELECT id FROM usuarios WHERE email = 'ana@prueba.test'), id, 1
                FROM productos WHERE slug LIKE 'prueba-%'
                """);
        guardar(ana, sofa, 1).andExpect(status().isConflict());
        unir(items(sofa, 1)).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(CarritoDtos.MAX_PRODUCTOS)));
    }

    @Test
    void cadaUsuarioVeSoloSuCarrito() throws Exception {
        guardar(ana, sofa, 2);
        Cookie luis = registrar("luis@prueba.test");
        mockMvc.perform(delete("/api/carrito/" + sofa).cookie(luis)).andExpect(jsonPath("$", hasSize(0)));
        mockMvc.perform(get("/api/carrito").cookie(ana)).andExpect(jsonPath("$", hasSize(1)));
    }

    private ResultActions guardar(Cookie sesion, long producto, int cantidad) throws Exception {
        return mockMvc.perform(json(put("/api/carrito/" + producto), "{\"cantidad\":" + cantidad + "}").cookie(sesion));
    }

    private ResultActions unir(String items) throws Exception {
        return mockMvc.perform(json(post("/api/carrito/unir"), "{\"items\":" + items + "}").cookie(ana));
    }

    /** items(1, 2, 5, 1) → [{"id":1,"cantidad":2},{"id":5,"cantidad":1}] */
    private static String items(long... pares) {
        StringBuilder json = new StringBuilder("[");
        for (int i = 0; i < pares.length; i += 2) {
            json.append(i == 0 ? "" : ",")
                    .append("{\"id\":%d,\"cantidad\":%d}".formatted(pares[i], pares[i + 1]));
        }
        return json.append("]").toString();
    }

    private long producto(String slug) {
        return jdbc.queryForObject("SELECT id FROM productos WHERE slug = ?", Long.class, slug);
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
