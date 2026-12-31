package com.ebanoindustries.api.pedido;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.server.ResponseStatusException;

import com.ebanoindustries.api.pedido.PedidoDtos.CrearPedidoRequest;

/**
 * Varios clientes compran la última unidad al mismo tiempo.
 * No es @Transactional: necesita transacciones reales, así que borra sus propios datos al final.
 */
@SpringBootTest
@ActiveProfiles("dev")
class PedidoConcurrenciaTest {

    private static final int CLIENTES = 5;

    @Autowired
    private PedidoService pedidos;
    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void laUltimaUnidadSeVendeUnaSolaVez() throws Exception {
        borrar();
        long producto = jdbc.queryForObject("""
                INSERT INTO productos (categoria_id, nombre, slug, sku, precio, stock)
                VALUES ((SELECT min(id) FROM categorias WHERE activa), 'Última', 'prueba-ultima', 'prueba-ultima', 1000, 1)
                RETURNING id
                """, Long.class);
        CountDownLatch salida = new CountDownLatch(1);
        List<Future<Boolean>> intentos = new ArrayList<>();
        try (ExecutorService hilos = Executors.newFixedThreadPool(CLIENTES)) {
            for (int i = 0; i < CLIENTES; i++) {
                long usuario = jdbc.queryForObject(
                        "INSERT INTO usuarios (nombre, email) VALUES ('Prueba', ?) RETURNING id", Long.class,
                        "cliente" + i + "@concurrencia.test");
                long direccion = jdbc.queryForObject("""
                        INSERT INTO direcciones (usuario_id, departamento, ciudad, direccion)
                        VALUES (?, 'Antioquia', 'Medellín', 'Calle 1') RETURNING id
                        """, Long.class, usuario);
                jdbc.update("INSERT INTO carrito_items (usuario_id, producto_id, cantidad) VALUES (?, ?, 1)", usuario,
                        producto);
                var datos = new CrearPedidoRequest(direccion, "Prueba", "3001234567", null, new BigDecimal(1000));
                intentos.add(hilos.submit(() -> {
                    salida.await();
                    try {
                        pedidos.crear(usuario, datos);
                        return true;
                    } catch (ResponseStatusException sinStock) {
                        return false;
                    }
                }));
            }
            salida.countDown();
        }

        int vendidos = 0;
        for (Future<Boolean> intento : intentos) {
            vendidos += intento.get() ? 1 : 0;
        }
        assertThat(vendidos).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT stock FROM productos WHERE id = ?", Integer.class, producto)).isZero();
    }

    @AfterEach
    void borrar() {
        jdbc.update("DELETE FROM pedidos WHERE usuario_id IN "
                + "(SELECT id FROM usuarios WHERE email LIKE '%@concurrencia.test')");
        jdbc.update("DELETE FROM usuarios WHERE email LIKE '%@concurrencia.test'");
        jdbc.update("DELETE FROM productos WHERE slug = 'prueba-ultima'");
    }
}
