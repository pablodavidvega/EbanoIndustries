package com.ebanoindustries.api.pedido;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ebanoindustries.api.carrito.CarritoDtos.ItemDto;
import com.ebanoindustries.api.carrito.CarritoService;
import com.ebanoindustries.api.catalogo.CatalogoService;
import com.ebanoindustries.api.pedido.PedidoDtos.CrearPedidoRequest;
import com.ebanoindustries.api.pedido.PedidoDtos.EnvioDto;
import com.ebanoindustries.api.pedido.PedidoDtos.HistorialDto;
import com.ebanoindustries.api.pedido.PedidoDtos.InstalacionDto;
import com.ebanoindustries.api.pedido.PedidoDtos.PedidoDto;
import com.ebanoindustries.api.pedido.PedidoDtos.PedidoItemDto;
import com.ebanoindustries.api.pedido.PedidoDtos.PedidoResumenDto;
import com.ebanoindustries.api.pedido.PedidoDtos.RastreoDto;
import com.ebanoindustries.api.pedido.PedidoDtos.RastreoItemDto;
import com.ebanoindustries.api.usuario.Direccion;
import com.ebanoindustries.api.usuario.DireccionRepository;

/**
 * Creación, consulta y cancelación de pedidos.
 *
 * El stock se descuenta al crear el pedido y se devuelve si se cancela o vence sin pago.
 * Para no vender dos veces la última unidad ni bloquear la base, las filas se bloquean siempre
 * en el mismo orden: usuario y luego productos por id.
 */
@Service
@Transactional
public class PedidoService {

    /** Evita que una sola cuenta reserve todo el inventario sin pagar. */
    static final int MAX_PENDIENTES = 3;

    /** "Envío e instalación incluidos". */
    private static final BigDecimal COSTO_ENVIO = BigDecimal.ZERO;
    static final ZoneId COLOMBIA = ZoneId.of("America/Bogota");

    /** Tiempo extra para un pago que el banco aún no confirma. */
    private static final Duration PRORROGA = Duration.ofMinutes(30);

    /** Qué pasó con el pedido al recibir un pago aprobado. Los tres últimos exigen devolver el dinero. */
    public enum ResultadoPago {
        PAGADO, REACTIVADO, SIN_STOCK, CANCELADO, YA_PAGADO
    }

    private record Fila(Long id, String nombre, String sku, BigDecimal precio, int stock, boolean visible) {
    }

    private record Linea(Fila producto, int cantidad, BigDecimal precioFinal) {

        BigDecimal subtotal() {
            return precioFinal.multiply(BigDecimal.valueOf(cantidad));
        }

        BigDecimal subtotalSinOferta() {
            return producto.precio().multiply(BigDecimal.valueOf(cantidad));
        }
    }

    private final JdbcClient jdbc;
    private final CarritoService carrito;
    private final CatalogoService catalogo;
    private final DireccionRepository direcciones;
    private final Clock clock;
    private final Duration plazoPago;

    public PedidoService(JdbcClient jdbc, CarritoService carrito, CatalogoService catalogo,
            DireccionRepository direcciones, Clock clock, @Value("${app.pedidos.plazo-pago}") Duration plazoPago) {
        this.jdbc = jdbc;
        this.carrito = carrito;
        this.catalogo = catalogo;
        this.direcciones = direcciones;
        this.clock = clock;
        this.plazoPago = plazoPago;
    }

    public PedidoDto crear(Long usuarioId, CrearPedidoRequest datos) {
        // Un doble clic espera aquí y luego encuentra el carrito vacío: no se duplica el pedido
        carrito.bloquear(usuarioId);
        Direccion direccion = direcciones.findByIdAndUsuarioId(datos.direccionId(), usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "La dirección no existe"));
        List<ItemDto> items = carrito.listar(usuarioId);
        if (items.isEmpty()) {
            throw conflicto("Tu carrito está vacío");
        }
        if (contarPendientes(usuarioId) >= MAX_PENDIENTES) {
            throw conflicto("Tienes " + MAX_PENDIENTES
                    + " pedidos pendientes de pago. Paga o cancela uno para hacer otro");
        }

        Instant ahora = clock.instant();
        List<Linea> lineas = reservar(items, ahora);
        BigDecimal subtotal = sumar(lineas, Linea::subtotalSinOferta);
        BigDecimal total = sumar(lineas, Linea::subtotal).add(COSTO_ENVIO);
        if (total.compareTo(datos.totalEsperado()) != 0) {
            throw conflicto("El precio o tu carrito cambiaron. Revisa el nuevo total y confirma otra vez");
        }

        String codigo = "EI-%d-%06d".formatted(ahora.atZone(COLOMBIA).getYear(),
                jdbc.sql("SELECT nextval('pedidos_codigo_seq')").query(Long.class).single());
        Long pedidoId = jdbc.sql("""
                INSERT INTO pedidos (codigo, usuario_id, subtotal, descuento, costo_envio, total, envio_nombre,
                    envio_telefono, envio_departamento, envio_ciudad, envio_direccion, envio_detalle, notas,
                    creado_en, actualizado_en, vence_en)
                VALUES (:codigo, :usuario, :subtotal, :descuento, :envio, :total, :nombre,
                    :telefono, :departamento, :ciudad, :direccion, :detalle, :notas, :ahora, :ahora, :vence)
                RETURNING id
                """)
                .param("codigo", codigo)
                .param("usuario", usuarioId)
                .param("subtotal", subtotal)
                .param("descuento", subtotal.add(COSTO_ENVIO).subtract(total))
                .param("envio", COSTO_ENVIO)
                .param("total", total)
                .param("nombre", datos.nombre().strip())
                .param("telefono", datos.telefono().strip())
                .param("departamento", direccion.getDepartamento())
                .param("ciudad", direccion.getCiudad())
                .param("direccion", direccion.getDireccion())
                .param("detalle", direccion.getDetalle())
                .param("notas", datos.notas() == null || datos.notas().isBlank() ? null : datos.notas().strip())
                .param("ahora", Timestamp.from(ahora))
                .param("vence", Timestamp.from(ahora.plus(plazoPago)))
                .query(Long.class)
                .single();

        for (Linea linea : lineas) {
            jdbc.sql("""
                    INSERT INTO pedido_items (pedido_id, producto_id, nombre_producto, sku, precio_unitario, cantidad,
                        subtotal)
                    VALUES (:pedido, :producto, :nombre, :sku, :precio, :cantidad, :subtotal)
                    """)
                    .param("pedido", pedidoId)
                    .param("producto", linea.producto().id())
                    .param("nombre", linea.producto().nombre())
                    .param("sku", linea.producto().sku())
                    .param("precio", linea.precioFinal())
                    .param("cantidad", linea.cantidad())
                    .param("subtotal", linea.subtotal())
                    .update();
        }
        registrar(pedidoId, "PENDIENTE_PAGO", "Pedido creado", usuarioId);
        carrito.vaciar(usuarioId);
        return obtener(usuarioId, codigo);
    }

    @Transactional(readOnly = true)
    public List<PedidoResumenDto> listar(Long usuarioId) {
        return jdbc.sql("""
                SELECT p.codigo, p.estado, p.total, p.creado_en,
                       (SELECT coalesce(sum(i.cantidad), 0) FROM pedido_items i WHERE i.pedido_id = p.id) AS unidades
                FROM pedidos p WHERE p.usuario_id = :usuario
                ORDER BY p.creado_en DESC, p.id DESC LIMIT 100
                """)
                .param("usuario", usuarioId)
                .query((rs, n) -> new PedidoResumenDto(rs.getString("codigo"), rs.getString("estado"),
                        rs.getBigDecimal("total"), rs.getInt("unidades"), instante(rs, "creado_en")))
                .list();
    }

    /** 404 también si el pedido es de otra persona: no se revela que existe. */
    @Transactional(readOnly = true)
    public PedidoDto obtener(Long usuarioId, String codigo) {
        return detalle(buscarId(usuarioId, codigo));
    }

    /** Sin revisar de quién es: quien llama debe haberlo comprobado. */
    PedidoDto detalle(Long id) {
        List<PedidoItemDto> items = jdbc.sql("""
                SELECT nombre_producto, sku, precio_unitario, cantidad, subtotal
                FROM pedido_items WHERE pedido_id = :id ORDER BY id
                """)
                .param("id", id)
                .query((rs, n) -> new PedidoItemDto(rs.getString("nombre_producto"), rs.getString("sku"),
                        rs.getBigDecimal("precio_unitario"), rs.getInt("cantidad"), rs.getBigDecimal("subtotal")))
                .list();
        List<HistorialDto> historial = historial(id);
        InstalacionDto instalacion = instalacion(id);
        String pago = jdbc.sql("""
                SELECT estado FROM pagos WHERE pedido_id = :id AND transaccion_id IS NOT NULL
                ORDER BY actualizado_en DESC, id DESC LIMIT 1
                """)
                .param("id", id)
                .query(String.class)
                .optional()
                .orElse(null);
        return jdbc.sql("SELECT * FROM pedidos WHERE id = :id")
                .param("id", id)
                .query((rs, n) -> new PedidoDto(rs.getString("codigo"), rs.getString("estado"),
                        rs.getBigDecimal("subtotal"), rs.getBigDecimal("descuento"), rs.getBigDecimal("costo_envio"),
                        rs.getBigDecimal("total"),
                        new EnvioDto(rs.getString("envio_nombre"), rs.getString("envio_telefono"),
                                rs.getString("envio_departamento"), rs.getString("envio_ciudad"),
                                rs.getString("envio_direccion"), rs.getString("envio_detalle")),
                        rs.getString("notas"), instante(rs, "creado_en"), instante(rs, "vence_en"), items, historial,
                        instalacion, pago))
                .single();
    }

    /** El mismo 404 si falla el código o el correo: no se revela cuál existe. */
    @Transactional(readOnly = true)
    public RastreoDto rastrear(String codigo, String email) {
        Long id = jdbc.sql("""
                SELECT p.id FROM pedidos p JOIN usuarios u ON u.id = p.usuario_id
                WHERE p.codigo = :codigo AND lower(u.email) = :email
                """)
                .param("codigo", codigo.strip().toUpperCase(Locale.ROOT))
                .param("email", email.strip().toLowerCase(Locale.ROOT))
                .query(Long.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No encontramos un pedido con ese código y correo"));
        List<RastreoItemDto> items = jdbc.sql(
                "SELECT nombre_producto, cantidad FROM pedido_items WHERE pedido_id = :id ORDER BY id")
                .param("id", id)
                .query((rs, n) -> new RastreoItemDto(rs.getString("nombre_producto"), rs.getInt("cantidad")))
                .list();
        List<HistorialDto> historial = historial(id);
        InstalacionDto instalacion = instalacion(id);
        return jdbc.sql("SELECT codigo, estado, creado_en FROM pedidos WHERE id = :id")
                .param("id", id)
                .query((rs, n) -> new RastreoDto(rs.getString("codigo"), rs.getString("estado"),
                        instante(rs, "creado_en"), items, historial, instalacion))
                .single();
    }

    private List<HistorialDto> historial(Long pedidoId) {
        return jdbc.sql("""
                SELECT estado, nota, creado_en FROM pedido_historial WHERE pedido_id = :id ORDER BY creado_en, id
                """)
                .param("id", pedidoId)
                .query(PedidoService::pasoHistorial)
                .list();
    }

    private InstalacionDto instalacion(Long pedidoId) {
        List<HistorialDto> pasos = jdbc.sql("""
                SELECT h.estado, h.nota, h.creado_en
                FROM instalacion_historial h JOIN instalaciones i ON i.id = h.instalacion_id
                WHERE i.pedido_id = :id ORDER BY h.creado_en, h.id
                """)
                .param("id", pedidoId)
                .query(PedidoService::pasoHistorial)
                .list();
        return jdbc.sql("SELECT estado, fecha_agendada, franja_horaria FROM instalaciones WHERE pedido_id = :id")
                .param("id", pedidoId)
                .query((rs, n) -> new InstalacionDto(rs.getString("estado"),
                        rs.getObject("fecha_agendada", LocalDate.class), rs.getString("franja_horaria"), pasos))
                .optional()
                .orElse(null);
    }

    private static HistorialDto pasoHistorial(ResultSet rs, int fila) throws SQLException {
        return new HistorialDto(rs.getString("estado"), rs.getString("nota"), instante(rs, "creado_en"));
    }

    public PedidoDto cancelar(Long usuarioId, String codigo) {
        Long id = buscarId(usuarioId, codigo);
        if (tienePagoEnCurso(id)) {
            throw conflicto("Hay un pago en proceso. Espera la confirmación del banco");
        }
        if (!cancelar(id, "PENDIENTE_PAGO", "Cancelado por el cliente", usuarioId)) {
            throw conflicto("Este pedido ya no se puede cancelar aquí. Escríbenos y te ayudamos");
        }
        return obtener(usuarioId, codigo);
    }

    /** Hay una transacción en Wompi sin resultado (PSE puede tardar). Se deja de esperar tras la prórroga. */
    @Transactional(readOnly = true)
    public boolean tienePagoEnCurso(Long pedidoId) {
        return jdbc.sql("""
                SELECT count(*) FROM pagos g JOIN pedidos p ON p.id = g.pedido_id
                WHERE g.pedido_id = :id AND g.estado = 'PENDIENTE' AND g.transaccion_id IS NOT NULL
                  AND p.vence_en > :limite
                """)
                .param("id", pedidoId)
                .param("limite", Timestamp.from(clock.instant().minus(PRORROGA)))
                .query(Integer.class)
                .single() > 0;
    }

    /**
     * Cancela un pedido cuyo plazo de pago terminó. Si hay un pago en curso espera la prórroga. false si no hay ninguno.
     * Va de uno en uno para que cada cancelación sea su propia transacción.
     */
    public boolean vencerSiguiente() {
        Optional<Long> vencido = jdbc.sql("""
                SELECT id FROM pedidos p WHERE estado = 'PENDIENTE_PAGO' AND vence_en <= :ahora
                  AND (vence_en <= :limite OR NOT EXISTS (SELECT 1 FROM pagos g WHERE g.pedido_id = p.id
                       AND g.estado = 'PENDIENTE' AND g.transaccion_id IS NOT NULL))
                ORDER BY vence_en LIMIT 1 FOR UPDATE SKIP LOCKED
                """)
                .param("ahora", Timestamp.from(clock.instant()))
                .param("limite", Timestamp.from(clock.instant().minus(PRORROGA)))
                .query(Long.class)
                .optional();
        return vencido.isPresent()
                && cancelar(vencido.get(), "PENDIENTE_PAGO", "Se venció el plazo para pagar", null);
    }

    /** Bloquea los productos, valida que se puedan vender y descuenta el stock. */
    private List<Linea> reservar(List<ItemDto> items, Instant ahora) {
        List<Long> ids = items.stream().map(ItemDto::id).toList();
        Map<Long, Fila> productos = jdbc.sql("""
                SELECT p.id, p.nombre, p.sku, p.precio, p.stock, (p.activo AND c.activa) AS visible
                FROM productos p JOIN categorias c ON c.id = p.categoria_id
                WHERE p.id IN (:ids) ORDER BY p.id FOR UPDATE OF p
                """)
                .param("ids", ids)
                .query(Fila.class)
                .stream()
                .collect(Collectors.toMap(Fila::id, Function.identity()));
        Map<Long, BigDecimal> ofertas = catalogo.preciosDeOferta(ids, ahora);

        return items.stream().map(item -> {
            Fila producto = productos.get(item.id());
            if (producto == null || !producto.visible()) {
                throw conflicto("Un producto de tu carrito ya no está disponible. Revisa tu carrito");
            }
            if (producto.stock() < item.cantidad()) {
                throw conflicto(producto.stock() == 0
                        ? "%s se agotó. Revisa tu carrito".formatted(producto.nombre())
                        : "Solo quedan %d unidades de %s. Revisa tu carrito".formatted(producto.stock(),
                                producto.nombre()));
            }
            jdbc.sql("UPDATE productos SET stock = stock - :cantidad WHERE id = :id")
                    .param("cantidad", item.cantidad())
                    .param("id", producto.id())
                    .update();
            return new Linea(producto, item.cantidad(), ofertas.getOrDefault(producto.id(), producto.precio()));
        }).toList();
    }

    /**
     * Aplica un pago aprobado y verificado. Quien llama ya bloqueó la fila del pedido.
     * Si el pedido venció, se reactiva cuando todavía hay unidades. Si lo canceló una persona, no se reactiva.
     */
    public ResultadoPago recibirPago(Long pedidoId) {
        String estado = jdbc.sql("SELECT estado FROM pedidos WHERE id = :id")
                .param("id", pedidoId).query(String.class).single();
        if (estado.equals("PENDIENTE_PAGO")) {
            marcarPagado(pedidoId, "Pago aprobado");
            return ResultadoPago.PAGADO;
        }
        if (!estado.equals("CANCELADO")) {
            return ResultadoPago.YA_PAGADO;
        }
        // Sin usuario en el historial = lo canceló el sistema por vencimiento
        boolean vencio = jdbc.sql("""
                SELECT usuario_id IS NULL FROM pedido_historial WHERE pedido_id = :id AND estado = 'CANCELADO'
                ORDER BY creado_en DESC, id DESC LIMIT 1
                """)
                .param("id", pedidoId).query(Boolean.class).single();
        if (!vencio) {
            registrar(pedidoId, "CANCELADO", "Recibimos un pago de este pedido cancelado. Te devolveremos el dinero",
                    null);
            return ResultadoPago.CANCELADO;
        }
        if (!volverAReservar(pedidoId)) {
            registrar(pedidoId, "CANCELADO",
                    "Tu pago llegó después del plazo y ya no quedan unidades. Te devolveremos el dinero", null);
            return ResultadoPago.SIN_STOCK;
        }
        marcarPagado(pedidoId, "CANCELADO", "Recibimos tu pago y reactivamos el pedido");
        return ResultadoPago.REACTIVADO;
    }

    /** Descuenta otra vez el stock de un pedido vencido. false, sin cambiar nada, si falta algún producto. */
    private boolean volverAReservar(Long pedidoId) {
        jdbc.sql("""
                SELECT id FROM productos WHERE id IN (SELECT producto_id FROM pedido_items WHERE pedido_id = :id)
                ORDER BY id FOR UPDATE
                """)
                .param("id", pedidoId).query(Long.class).list();
        int faltantes = jdbc.sql("""
                SELECT count(*) FROM pedido_items i LEFT JOIN productos p ON p.id = i.producto_id
                WHERE i.pedido_id = :id AND (p.id IS NULL OR p.stock < i.cantidad)
                """)
                .param("id", pedidoId).query(Integer.class).single();
        if (faltantes > 0) {
            return false;
        }
        jdbc.sql("""
                UPDATE productos p SET stock = p.stock - i.cantidad
                FROM pedido_items i WHERE i.pedido_id = :id AND i.producto_id = p.id
                """)
                .param("id", pedidoId).update();
        return true;
    }

    /**
     * Confirma el pago y, si algún producto lo requiere, abre su instalación.
     * false si el pedido ya no estaba pendiente. Solo debe llamarse con un pago verificado.
     */
    boolean marcarPagado(Long pedidoId, String nota) {
        return marcarPagado(pedidoId, "PENDIENTE_PAGO", nota);
    }

    private boolean marcarPagado(Long pedidoId, String desde, String nota) {
        if (!cambiarEstado(pedidoId, desde, "PAGADO", nota, null)) {
            return false;
        }
        jdbc.sql("""
                WITH nueva AS (
                    INSERT INTO instalaciones (pedido_id)
                    SELECT :id WHERE EXISTS (
                        SELECT 1 FROM pedido_items i JOIN productos p ON p.id = i.producto_id
                        WHERE i.pedido_id = :id AND p.requiere_instalacion)
                    RETURNING id)
                INSERT INTO instalacion_historial (instalacion_id, estado, creado_en)
                SELECT id, 'PENDIENTE', :ahora FROM nueva
                """)
                .param("id", pedidoId)
                .param("ahora", Timestamp.from(clock.instant()))
                .update();
        return true;
    }

    /** Pasa de un estado a otro y lo deja en el historial. false si ya no estaba en `desde`. */
    boolean cambiarEstado(Long pedidoId, String desde, String hasta, String nota, Long usuarioId) {
        int cambiados = jdbc.sql("""
                UPDATE pedidos SET estado = :hasta, actualizado_en = :ahora WHERE id = :id AND estado = :desde
                """)
                .param("hasta", hasta)
                .param("ahora", Timestamp.from(clock.instant()))
                .param("id", pedidoId)
                .param("desde", desde)
                .update();
        if (cambiados > 0) {
            registrar(pedidoId, hasta, nota, usuarioId);
        }
        return cambiados > 0;
    }

    /** Cancela y devuelve el stock. false si el pedido ya no estaba en `desde` (por ejemplo, se pagó en ese instante). */
    boolean cancelar(Long pedidoId, String desde, String nota, Long usuarioId) {
        // El historial va antes que el stock para respetar el orden de bloqueo: usuario y luego productos
        if (!cambiarEstado(pedidoId, desde, "CANCELADO", nota, usuarioId)) {
            return false;
        }
        jdbc.sql("""
                SELECT id FROM productos WHERE id IN (SELECT producto_id FROM pedido_items WHERE pedido_id = :id)
                ORDER BY id FOR UPDATE
                """)
                .param("id", pedidoId)
                .query(Long.class)
                .list();
        jdbc.sql("""
                UPDATE productos p SET stock = p.stock + i.cantidad
                FROM pedido_items i WHERE i.pedido_id = :id AND i.producto_id = p.id
                """)
                .param("id", pedidoId)
                .update();
        return true;
    }

    private void registrar(Long pedidoId, String estado, String nota, Long usuarioId) {
        jdbc.sql("""
                INSERT INTO pedido_historial (pedido_id, estado, nota, usuario_id, creado_en)
                VALUES (:pedido, :estado, :nota, :usuario, :ahora)
                """)
                .param("pedido", pedidoId)
                .param("estado", estado)
                .param("nota", nota)
                .param("usuario", usuarioId)
                .param("ahora", Timestamp.from(clock.instant()))
                .update();
    }

    private int contarPendientes(Long usuarioId) {
        return jdbc.sql("SELECT count(*) FROM pedidos WHERE usuario_id = :usuario AND estado = 'PENDIENTE_PAGO'")
                .param("usuario", usuarioId)
                .query(Integer.class)
                .single();
    }

    private Long buscarId(Long usuarioId, String codigo) {
        return jdbc.sql("SELECT id FROM pedidos WHERE codigo = :codigo AND usuario_id = :usuario")
                .param("codigo", codigo)
                .param("usuario", usuarioId)
                .query(Long.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "El pedido no existe"));
    }

    private static BigDecimal sumar(List<Linea> lineas, Function<Linea, BigDecimal> valor) {
        return lineas.stream().map(valor).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static Instant instante(ResultSet rs, String columna) throws SQLException {
        Timestamp valor = rs.getTimestamp(columna);
        return valor == null ? null : valor.toInstant();
    }

    private static ResponseStatusException conflicto(String mensaje) {
        return new ResponseStatusException(HttpStatus.CONFLICT, mensaje);
    }
}
