package com.ebanoindustries.api.carrito;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ebanoindustries.api.carrito.CarritoDtos.ItemDto;

/**
 * Carrito guardado en la cuenta (tabla carrito_items).
 * Usa SQL directo porque son filas simples y el bloqueo por usuario evita duplicados.
 * El stock no se valida aquí: cambia con el tiempo, así que se revisa al mostrar el carrito y al crear el pedido.
 */
@Service
@Transactional
public class CarritoService {

    private final JdbcClient jdbc;

    public CarritoService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<ItemDto> listar(Long usuarioId) {
        return jdbc.sql("""
                SELECT producto_id AS id, cantidad FROM carrito_items
                WHERE usuario_id = :usuario ORDER BY agregado_en, producto_id
                """)
                .param("usuario", usuarioId)
                .query(ItemDto.class)
                .list();
    }

    public List<ItemDto> guardar(Long usuarioId, Long productoId, int cantidad) {
        bloquear(usuarioId);
        if (!actualizar(usuarioId, productoId, cantidad, false)) {
            if (contar(usuarioId) >= CarritoDtos.MAX_PRODUCTOS) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Tu carrito ya tiene " + CarritoDtos.MAX_PRODUCTOS + " productos distintos, el máximo permitido");
            }
            if (!insertar(usuarioId, productoId, cantidad)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "El producto ya no está disponible");
            }
        }
        return listar(usuarioId);
    }

    /**
     * Si un producto está en los dos carritos queda la cantidad mayor. No se suman: así, repetir la
     * petición (por ejemplo, tras un corte de red) no cambia el resultado.
     * Se omiten los productos retirados y los que pasen del máximo.
     */
    public List<ItemDto> unir(Long usuarioId, List<ItemDto> items) {
        bloquear(usuarioId);
        int total = contar(usuarioId);
        for (ItemDto item : items) {
            if (!actualizar(usuarioId, item.id(), item.cantidad(), true)
                    && total < CarritoDtos.MAX_PRODUCTOS
                    && insertar(usuarioId, item.id(), item.cantidad())) {
                total++;
            }
        }
        return listar(usuarioId);
    }

    public List<ItemDto> quitar(Long usuarioId, Long productoId) {
        jdbc.sql("DELETE FROM carrito_items WHERE usuario_id = :usuario AND producto_id = :producto")
                .param("usuario", usuarioId)
                .param("producto", productoId)
                .update();
        return listar(usuarioId);
    }

    /** Al crear el pedido. */
    public void vaciar(Long usuarioId) {
        jdbc.sql("DELETE FROM carrito_items WHERE usuario_id = :usuario").param("usuario", usuarioId).update();
    }

    /** Pone en fila los cambios simultáneos del mismo usuario (dos pestañas, celular y computador). */
    public void bloquear(Long usuarioId) {
        jdbc.sql("SELECT id FROM usuarios WHERE id = :usuario FOR UPDATE")
                .param("usuario", usuarioId)
                .query(Long.class)
                .single();
    }

    private int contar(Long usuarioId) {
        return jdbc.sql("SELECT count(*) FROM carrito_items WHERE usuario_id = :usuario")
                .param("usuario", usuarioId)
                .query(Integer.class)
                .single();
    }

    /** false si el producto no estaba en el carrito. */
    private boolean actualizar(Long usuarioId, Long productoId, int cantidad, boolean conservarMayor) {
        return jdbc.sql("""
                UPDATE carrito_items
                SET cantidad = CASE WHEN :mayor THEN GREATEST(cantidad, :cantidad) ELSE :cantidad END
                WHERE usuario_id = :usuario AND producto_id = :producto
                """)
                .param("mayor", conservarMayor)
                .param("cantidad", cantidad)
                .param("usuario", usuarioId)
                .param("producto", productoId)
                .update() > 0;
    }

    /** false si el producto no existe o está inactivo. */
    private boolean insertar(Long usuarioId, Long productoId, int cantidad) {
        // clock_timestamp() y no now(): conserva el orden entre productos de una misma transacción
        return jdbc.sql("""
                INSERT INTO carrito_items (usuario_id, producto_id, cantidad, agregado_en)
                SELECT :usuario, id, :cantidad, clock_timestamp() FROM productos
                WHERE id = :producto AND activo
                """)
                .param("usuario", usuarioId)
                .param("cantidad", cantidad)
                .param("producto", productoId)
                .update() > 0;
    }
}
