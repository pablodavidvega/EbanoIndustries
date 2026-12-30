package com.ebanoindustries.api.auth;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManager;
import jakarta.servlet.http.Cookie;

/**
 * Pruebas de registro, sesión, permisos y direcciones contra PostgreSQL.
 * Cada prueba se revierte al terminar: no deja usuarios en la base local.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class AuthTest {

    private static final String CLAVE = "clave-segura-1";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private EntityManager em;

    @Test
    void registroIniciaSesionConCookieSegura() throws Exception {
        mockMvc.perform(json(post("/api/auth/registro"), registro("Ana@Prueba.test", CLAVE, true)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("ana@prueba.test"))
                .andExpect(jsonPath("$.rol").value("CLIENTE"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(cookie().httpOnly(SesionService.COOKIE, true))
                .andExpect(cookie().sameSite(SesionService.COOKIE, "Lax"));
    }

    @Test
    void registroIgnoraElRolEnviado() throws Exception {
        String cuerpo = registro("ana@prueba.test", CLAVE, true).replace("{", "{\"rol\":\"ADMIN\",");
        mockMvc.perform(json(post("/api/auth/registro"), cuerpo))
                .andExpect(jsonPath("$.rol").value("CLIENTE"));
    }

    @Test
    void registroValidaLosCampos() throws Exception {
        mockMvc.perform(json(post("/api/auth/registro"), registro("no-es-correo", "corta", false)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.email").value("Escribe un correo válido"))
                .andExpect(jsonPath("$.errores.password").exists())
                .andExpect(jsonPath("$.errores.aceptaDatos").exists());
    }

    @Test
    void registroRechazaClaveDeMasDe72Bytes() throws Exception {
        mockMvc.perform(json(post("/api/auth/registro"), registro("ana@prueba.test", "ñ".repeat(40), true)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("La contraseña es demasiado larga"));
    }

    @Test
    void correoRepetidoDevuelve409() throws Exception {
        registrar("ana@prueba.test");
        mockMvc.perform(json(post("/api/auth/registro"), registro("ANA@prueba.test", CLAVE, true)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Ya existe una cuenta con este correo"));
    }

    @Test
    void loginCorrectoYDatosDeLaSesion() throws Exception {
        registrar("ana@prueba.test");
        Cookie sesion = login("Ana@prueba.test", CLAVE);
        mockMvc.perform(get("/api/auth/me").cookie(sesion))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("ana@prueba.test"));
    }

    @Test
    void loginFallidoNoRevelaSiElCorreoExiste() throws Exception {
        registrar("ana@prueba.test");
        for (String email : new String[] { "ana@prueba.test", "nadie@prueba.test" }) {
            mockMvc.perform(json(post("/api/auth/login"), credenciales(email, "otra-clave")))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value("Correo o contraseña incorrectos"))
                    .andExpect(cookie().doesNotExist(SesionService.COOKIE));
        }
    }

    @Test
    void sinSesionDevuelve401() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Inicia sesión para continuar"));
        mockMvc.perform(get("/api/cuenta/direcciones")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/lo-que-sea")).andExpect(status().isUnauthorized());
    }

    @Test
    void cookieFalsaSeIgnoraYNoBloqueaLoPublico() throws Exception {
        Cookie falsa = new Cookie(SesionService.COOKIE, "eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.");
        mockMvc.perform(get("/api/auth/me").cookie(falsa)).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/categorias").cookie(falsa)).andExpect(status().isOk());
    }

    @Test
    void cuentaDesactivadaPierdeLaSesionDeInmediato() throws Exception {
        Cookie sesion = registrar("ana@prueba.test");
        em.flush();
        jdbc.update("UPDATE usuarios SET activo = FALSE WHERE email = 'ana@prueba.test'");
        em.clear();
        mockMvc.perform(get("/api/auth/me").cookie(sesion)).andExpect(status().isUnauthorized());
        mockMvc.perform(json(post("/api/auth/login"), credenciales("ana@prueba.test", CLAVE)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutBorraLaCookie() throws Exception {
        mockMvc.perform(post("/api/auth/logout"))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge(SesionService.COOKIE, 0));
    }

    @Test
    void soloElAdministradorEntraAAdmin() throws Exception {
        mockMvc.perform(get("/api/admin/lo-que-sea").cookie(registrar("ana@prueba.test")))
                .andExpect(status().isForbidden());
        // 404: pasó la seguridad, pero esa ruta todavía no existe
        mockMvc.perform(get("/api/admin/lo-que-sea").cookie(login("admin@ebano.local", "ebano-admin-dev")))
                .andExpect(status().isNotFound());
    }

    @Test
    void otroOrigenEsRechazado() throws Exception {
        mockMvc.perform(json(post("/api/auth/login"), credenciales("a@b.test", CLAVE))
                .header("Origin", "https://sitio-malo.test")).andExpect(status().isForbidden());
    }

    @Test
    void actualizaElPerfil() throws Exception {
        Cookie sesion = registrar("ana@prueba.test");
        mockMvc.perform(json(put("/api/cuenta/perfil"),
                "{\"nombre\":\"Ana Ruiz\",\"telefono\":\"300 123 4567\",\"documento\":\"\"}").cookie(sesion))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Ana Ruiz"))
                .andExpect(jsonPath("$.documento").isEmpty());
        mockMvc.perform(json(put("/api/cuenta/perfil"), "{\"nombre\":\"Ana\",\"telefono\":\"abc\"}").cookie(sesion))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.telefono").exists());
    }

    @Test
    void siempreHayUnaSolaDireccionPrincipal() throws Exception {
        Cookie sesion = registrar("ana@prueba.test");
        int primera = crearDireccion(sesion, "Calle 1", false); // la primera queda como principal
        int segunda = crearDireccion(sesion, "Calle 2", true);

        mockMvc.perform(get("/api/cuenta/direcciones").cookie(sesion))
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].id").value(segunda))
                .andExpect(jsonPath("$[0].principal").value(true))
                .andExpect(jsonPath("$[1].principal").value(false));

        mockMvc.perform(delete("/api/cuenta/direcciones/" + segunda).cookie(sesion))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/cuenta/direcciones").cookie(sesion))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(primera))
                .andExpect(jsonPath("$[0].principal").value(true));
    }

    @Test
    void nadieTocaDireccionesDeOtro() throws Exception {
        int deAna = crearDireccion(registrar("ana@prueba.test"), "Calle 1", true);
        Cookie luis = registrar("luis@prueba.test");
        mockMvc.perform(json(put("/api/cuenta/direcciones/" + deAna), direccion("Calle 9", true)).cookie(luis))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/cuenta/direcciones/" + deAna).cookie(luis)).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/cuenta/direcciones").cookie(luis)).andExpect(jsonPath("$", hasSize(0)));
    }

    // --- Utilidades ---

    private Cookie registrar(String email) throws Exception {
        return mockMvc.perform(json(post("/api/auth/registro"), registro(email, CLAVE, true)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getCookie(SesionService.COOKIE);
    }

    private Cookie login(String email, String password) throws Exception {
        return mockMvc.perform(json(post("/api/auth/login"), credenciales(email, password)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SesionService.COOKIE);
    }

    private int crearDireccion(Cookie sesion, String calle, boolean principal) throws Exception {
        String respuesta = mockMvc
                .perform(json(post("/api/cuenta/direcciones"), direccion(calle, principal)).cookie(sesion))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(respuesta, "$.id");
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder peticion, String cuerpo) {
        return peticion.contentType(MediaType.APPLICATION_JSON).content(cuerpo);
    }

    private static String registro(String email, String password, boolean aceptaDatos) {
        return "{\"nombre\":\"Ana\",\"email\":\"%s\",\"password\":\"%s\",\"aceptaDatos\":%s}"
                .formatted(email, password, aceptaDatos);
    }

    private static String credenciales(String email, String password) {
        return "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password);
    }

    private static String direccion(String calle, boolean principal) {
        return "{\"departamento\":\"Cundinamarca\",\"ciudad\":\"Bogotá\",\"direccion\":\"%s\",\"principal\":%s}"
                .formatted(calle, principal);
    }
}
