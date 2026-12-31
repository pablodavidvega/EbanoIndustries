package com.ebanoindustries.api.catalogo;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Pruebas de integración del catálogo contra PostgreSQL con los datos de demostración.
 * Requiere la base local: docker compose up -d
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class CatalogoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ProductoRepository productos;

    @Test
    void listaCategoriasEnOrden() throws Exception {
        mockMvc.perform(get("/api/categorias"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[0].slug").value("salas"));
    }

    @Test
    void categoriaInexistenteDevuelve404() throws Exception {
        mockMvc.perform(get("/api/categorias/no-existe"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("La categoría no existe"));
    }

    @Test
    void filtraPorCategoria() throws Exception {
        mockMvc.perform(get("/api/productos").param("categoria", "comedores"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(4))
                .andExpect(jsonPath("$.items[*].categoria.slug", everyItem(org.hamcrest.Matchers.is("comedores"))));
    }

    @Test
    void buscaSinTildesNiMayusculas() throws Exception {
        // "Cómoda" está guardada con tilde
        mockMvc.perform(get("/api/productos").param("q", "COMODA"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].slug", hasItem("comoda-valencia")));
    }

    @Test
    void buscaPorVariasPalabras() throws Exception {
        mockMvc.perform(get("/api/productos").param("q", "mesa teca"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].slug").value("mesa-exterior-teca"));
    }

    @Test
    void soloOfertasTraenPrecioDeOferta() throws Exception {
        mockMvc.perform(get("/api/productos").param("ofertas", "true").param("size", "48"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(6))
                .andExpect(jsonPath("$.items[*].precioOferta", everyItem(notNullValue())));
    }

    @Test
    void ordenaPorPrecioAscendente() throws Exception {
        mockMvc.perform(get("/api/productos").param("orden", "precio-asc").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].slug").value("repisa-flotante-trio"))
                .andExpect(jsonPath("$.totalPages", greaterThan(1)));
    }

    @Test
    void filtraPorIdsConStock() throws Exception {
        Long sofa = productos.findBySlugAndActivoTrue("sofa-milan-3-puestos").orElseThrow().getId();
        Long mesa = productos.findBySlugAndActivoTrue("mesa-centro-ebano").orElseThrow().getId();

        // Los ids que no existen se omiten sin error
        mockMvc.perform(get("/api/productos").param("ids", sofa + "," + mesa + ",999999999"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.items[*].id", containsInAnyOrder(sofa.intValue(), mesa.intValue())))
                .andExpect(jsonPath("$.items[*].stock", everyItem(greaterThan(0))));
    }

    @Test
    void idsVaciosNoTraenTodoElCatalogo() throws Exception {
        mockMvc.perform(get("/api/productos").param("ids", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void limitaElTamanoDePagina() throws Exception {
        mockMvc.perform(get("/api/productos").param("size", "1000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(CatalogoService.TAMANO_MAXIMO));
    }

    @Test
    void detalleDeProductoConOferta() throws Exception {
        mockMvc.perform(get("/api/productos/sofa-milan-3-puestos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Sofá Milán 3 puestos"))
                .andExpect(jsonPath("$.categoria.slug").value("salas"))
                .andExpect(jsonPath("$.precioOferta").value(2790000.0))
                .andExpect(jsonPath("$.ofertaHasta", notNullValue()))
                .andExpect(jsonPath("$.medidas.anchoCm").value(220.0));
    }

    @Test
    void productoInexistenteDevuelve404() throws Exception {
        mockMvc.perform(get("/api/productos/no-existe"))
                .andExpect(status().isNotFound());
    }
}
