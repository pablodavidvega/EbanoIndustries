package com.ebanoindustries.api.pedido;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ebanoindustries.api.catalogo.CatalogoDtos.PageDto;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.AgendarRequest;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.CambioEstadoRequest;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.ClienteDto;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.FilaInstalacionDto;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.FilaPedidoDto;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.ListadoDto;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.PagoDto;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.PedidoAdminDto;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.TecnicoDto;

/**
 * Pedidos e instalaciones para el administrador.
 * Cada cambio bloquea primero la fila del pedido: dos administradores no se pisan.
 */
@Service
@Transactional
public class PedidosAdminService {

    static final int POR_PAGINA = 20;

    /** PAGADO no aparece como destino: solo lo pone la confirmación del pago. */
    private static final Map<String, List<String>> SIGUIENTES = Map.of(
            "PENDIENTE_PAGO", List.of("CANCELADO"),
            "PAGADO", List.of("EN_PREPARACION", "CANCELADO"),
            "EN_PREPARACION", List.of("DESPACHADO", "CANCELADO"),
            "DESPACHADO", List.of("ENTREGADO"),
            "ENTREGADO", List.of(),
            "CANCELADO", List.of());

    private static final Map<String, List<String>> SIGUIENTES_INSTALACION = Map.of(
            "AGENDADA", List.of("EN_CAMINO", "INSTALADA"),
            "EN_CAMINO", List.of("INSTALADA"));

    private static final List<String> AGENDABLES = List.of("PENDIENTE", "AGENDADA", "EN_CAMINO");

    private record Fila(Long id, String estado) {
    }

    private record Agenda(Long id, String estado, LocalDate fecha, String franja) {
    }

    private final JdbcClient jdbc;
    private final PedidoService pedidos;
    private final Clock clock;
    private final boolean desarrollo;

    public PedidosAdminService(JdbcClient jdbc, PedidoService pedidos, Clock clock, Environment entorno) {
        this.jdbc = jdbc;
        this.pedidos = pedidos;
        this.clock = clock;
        this.desarrollo = entorno.acceptsProfiles(Profiles.of("dev"));
    }

    @Transactional(readOnly = true)
    public ListadoDto listar(String estado, String q, boolean porDevolver, int page) {
        int pagina = Math.max(page, 0);
        String patron = "%" + q.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        String filtro = """
                FROM pedidos p JOIN usuarios u ON u.id = p.usuario_id
                WHERE (:estado = '' OR p.estado = :estado)
                  AND (NOT :porDevolver OR EXISTS (SELECT 1 FROM pagos g
                       WHERE g.pedido_id = p.id AND g.devolucion = 'PENDIENTE'))
                  AND (p.codigo ILIKE :q OR u.email ILIKE :q OR p.envio_telefono ILIKE :q
                       OR f_unaccent(p.envio_nombre) ILIKE f_unaccent(:q) OR f_unaccent(u.nombre) ILIKE f_unaccent(:q))
                """;
        long total = jdbc.sql("SELECT count(*) " + filtro)
                .param("estado", estado).param("q", patron).param("porDevolver", porDevolver)
                .query(Long.class).single();
        List<FilaPedidoDto> filas = jdbc.sql("""
                SELECT p.codigo, p.estado, p.total, p.creado_en, u.nombre, p.envio_ciudad,
                       (SELECT coalesce(sum(i.cantidad), 0) FROM pedido_items i WHERE i.pedido_id = p.id) AS unidades,
                       (SELECT i.estado FROM instalaciones i WHERE i.pedido_id = p.id) AS instalacion
                """ + filtro + " ORDER BY p.creado_en DESC, p.id DESC LIMIT :limite OFFSET :salto")
                .param("estado", estado).param("q", patron).param("porDevolver", porDevolver)
                .param("limite", POR_PAGINA).param("salto", (long) pagina * POR_PAGINA)
                .query((rs, n) -> new FilaPedidoDto(rs.getString("codigo"), rs.getString("estado"),
                        rs.getBigDecimal("total"), rs.getInt("unidades"), rs.getTimestamp("creado_en").toInstant(),
                        rs.getString("nombre"), rs.getString("envio_ciudad"), rs.getString("instalacion")))
                .list();
        Map<String, Long> conteos = jdbc.sql("SELECT estado, count(*) AS total FROM pedidos GROUP BY estado")
                .query((rs, n) -> Map.entry(rs.getString("estado"), rs.getLong("total")))
                .stream()
                .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
        long devoluciones = jdbc.sql("SELECT count(DISTINCT pedido_id) FROM pagos WHERE devolucion = 'PENDIENTE'")
                .query(Long.class).single();
        int paginas = (int) ((total + POR_PAGINA - 1) / POR_PAGINA);
        return new ListadoDto(new PageDto<>(filas, pagina, POR_PAGINA, total, paginas), conteos, devoluciones);
    }

    @Transactional(readOnly = true)
    public PedidoAdminDto obtener(String codigo) {
        return detalle(buscar(codigo, false));
    }

    public PedidoAdminDto cambiarEstado(Long adminId, String codigo, CambioEstadoRequest datos) {
        Fila pedido = buscar(codigo, true);
        String nota = limpiar(datos.nota());
        validarCambio(SIGUIENTES, pedido.estado(), datos.estado());
        if (datos.estado().equals("CANCELADO")) {
            if (nota == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escribe el motivo de la cancelación");
            }
            cancelarInstalacion(pedido.id(), nota, adminId);
            pedidos.cancelar(pedido.id(), pedido.estado(), nota, adminId);
            jdbc.sql("""
                    UPDATE pagos SET devolucion = 'PENDIENTE', novedad = 'El pedido se canceló después de pagado'
                    WHERE pedido_id = :id AND estado = 'APROBADO' AND devolucion IS NULL
                    """)
                    .param("id", pedido.id())
                    .update();
        } else {
            pedidos.cambiarEstado(pedido.id(), pedido.estado(), datos.estado(), nota, adminId);
        }
        return obtener(codigo);
    }

    public PedidoAdminDto agendar(Long adminId, String codigo, AgendarRequest datos) {
        Fila pedido = buscar(codigo, true);
        Agenda actual = agenda(pedido.id());
        if (!sePuedeAgendar(pedido, actual)) {
            throw conflicto("La instalación de este pedido no se puede agendar");
        }
        if (datos.fecha().isBefore(LocalDate.now(clock.withZone(PedidoService.COLOMBIA)))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Elige un día de hoy en adelante");
        }
        jdbc.sql("""
                UPDATE instalaciones SET estado = 'AGENDADA', fecha_agendada = :fecha, franja_horaria = :franja,
                    tecnico_nombre = :tecnico, tecnico_telefono = :telefono, notas = :notas, actualizado_en = :ahora
                WHERE id = :id
                """)
                .param("fecha", datos.fecha())
                .param("franja", datos.franja().strip())
                .param("tecnico", limpiar(datos.tecnicoNombre()))
                .param("telefono", limpiar(datos.tecnicoTelefono()))
                .param("notas", limpiar(datos.notas()))
                .param("ahora", ahora())
                .param("id", actual.id())
                .update();
        // Cambiar solo el técnico o las notas internas no es una novedad para el cliente
        boolean mismaCita = actual.estado().equals("AGENDADA") && datos.fecha().equals(actual.fecha())
                && Objects.equals(datos.franja().strip(), actual.franja());
        if (!mismaCita) {
            registrarInstalacion(actual.id(), "AGENDADA", actual.fecha() == null ? null : "Cambio de fecha", adminId);
        }
        return obtener(codigo);
    }

    public PedidoAdminDto cambiarInstalacion(Long adminId, String codigo, CambioEstadoRequest datos) {
        Fila pedido = buscar(codigo, true);
        Agenda actual = agenda(pedido.id());
        if (actual == null) {
            throw conflicto("Este pedido no tiene instalación");
        }
        validarCambio(SIGUIENTES_INSTALACION, actual.estado(), datos.estado());
        moverInstalacion(actual.id(), datos.estado(), limpiar(datos.nota()), adminId);
        return obtener(codigo);
    }

    public PedidoAdminDto marcarDevuelto(String codigo, Long pagoId) {
        Fila pedido = buscar(codigo, true);
        int cambiados = jdbc.sql("""
                UPDATE pagos SET devolucion = 'HECHA', actualizado_en = :ahora
                WHERE id = :pago AND pedido_id = :pedido AND devolucion = 'PENDIENTE'
                """)
                .param("ahora", ahora())
                .param("pago", pagoId)
                .param("pedido", pedido.id())
                .update();
        if (cambiados == 0) {
            throw conflicto("Este pago no tiene una devolución pendiente");
        }
        return obtener(codigo);
    }

    @Transactional(readOnly = true)
    public List<FilaInstalacionDto> instalacionesActivas() {
        return jdbc.sql("""
                SELECT p.codigo, i.estado, p.estado AS estado_pedido, i.fecha_agendada AS fecha,
                       i.franja_horaria AS franja, i.tecnico_nombre AS tecnico, p.envio_nombre AS cliente,
                       p.envio_telefono AS telefono, p.envio_direccion AS direccion, p.envio_ciudad AS ciudad
                FROM instalaciones i JOIN pedidos p ON p.id = i.pedido_id
                WHERE i.estado IN ('PENDIENTE', 'AGENDADA', 'EN_CAMINO')
                ORDER BY i.fecha_agendada NULLS FIRST, i.franja_horaria, i.id LIMIT 200
                """)
                .query(FilaInstalacionDto.class)
                .list();
    }

    /** Ver PagoSimuladoController: solo se expone en desarrollo. */
    PedidoAdminDto simularPago(String codigo) {
        if (!desarrollo) {
            throw new IllegalStateException("El pago simulado solo existe en desarrollo");
        }
        if (!pedidos.marcarPagado(buscar(codigo, true).id(), "Pago simulado (desarrollo)")) {
            throw conflicto("Este pedido ya no está pendiente de pago");
        }
        return obtener(codigo);
    }

    private PedidoAdminDto detalle(Fila pedido) {
        ClienteDto cliente = jdbc.sql("""
                SELECT u.nombre, u.email, u.telefono, u.documento
                FROM usuarios u JOIN pedidos p ON p.usuario_id = u.id WHERE p.id = :id
                """)
                .param("id", pedido.id())
                .query(ClienteDto.class)
                .single();
        TecnicoDto tecnico = jdbc.sql("""
                SELECT tecnico_nombre AS nombre, tecnico_telefono AS telefono, notas
                FROM instalaciones WHERE pedido_id = :id
                """)
                .param("id", pedido.id())
                .query(TecnicoDto.class)
                .optional()
                .orElse(null);
        Agenda agenda = agenda(pedido.id());
        return new PedidoAdminDto(pedidos.detalle(pedido.id()), cliente, tecnico, SIGUIENTES.get(pedido.estado()),
                agenda == null ? List.of() : SIGUIENTES_INSTALACION.getOrDefault(agenda.estado(), List.of()),
                sePuedeAgendar(pedido, agenda), desarrollo && pedido.estado().equals("PENDIENTE_PAGO"),
                pagos(pedido.id()));
    }

    /** Los que llegaron a Wompi; los intentos abandonados no se muestran. */
    private List<PagoDto> pagos(Long pedidoId) {
        return jdbc.sql("""
                SELECT id, estado, metodo, monto, transaccion_id, devolucion, novedad, actualizado_en
                FROM pagos WHERE pedido_id = :id AND transaccion_id IS NOT NULL ORDER BY id
                """)
                .param("id", pedidoId)
                .query((rs, n) -> new PagoDto(rs.getLong("id"), rs.getString("estado"), rs.getString("metodo"),
                        rs.getBigDecimal("monto"), rs.getString("transaccion_id"), rs.getString("devolucion"),
                        rs.getString("novedad"), rs.getTimestamp("actualizado_en").toInstant()))
                .list();
    }

    private static boolean sePuedeAgendar(Fila pedido, Agenda agenda) {
        return agenda != null && AGENDABLES.contains(agenda.estado()) && !pedido.estado().equals("CANCELADO");
    }

    private Fila buscar(String codigo, boolean bloquear) {
        return jdbc.sql("SELECT id, estado FROM pedidos WHERE codigo = :codigo" + (bloquear ? " FOR UPDATE" : ""))
                .param("codigo", codigo)
                .query(Fila.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "El pedido no existe"));
    }

    private Agenda agenda(Long pedidoId) {
        return jdbc.sql("""
                SELECT id, estado, fecha_agendada AS fecha, franja_horaria AS franja
                FROM instalaciones WHERE pedido_id = :id
                """)
                .param("id", pedidoId)
                .query(Agenda.class)
                .optional()
                .orElse(null);
    }

    private void cancelarInstalacion(Long pedidoId, String nota, Long adminId) {
        Agenda agenda = agenda(pedidoId);
        if (agenda != null && AGENDABLES.contains(agenda.estado())) {
            moverInstalacion(agenda.id(), "CANCELADA", nota, adminId);
        }
    }

    private void moverInstalacion(Long id, String estado, String nota, Long adminId) {
        jdbc.sql("UPDATE instalaciones SET estado = :estado, actualizado_en = :ahora WHERE id = :id")
                .param("estado", estado)
                .param("ahora", ahora())
                .param("id", id)
                .update();
        registrarInstalacion(id, estado, nota, adminId);
    }

    private void registrarInstalacion(Long id, String estado, String nota, Long adminId) {
        jdbc.sql("""
                INSERT INTO instalacion_historial (instalacion_id, estado, nota, usuario_id, creado_en)
                VALUES (:id, :estado, :nota, :usuario, :ahora)
                """)
                .param("id", id)
                .param("estado", estado)
                .param("nota", nota)
                .param("usuario", adminId)
                .param("ahora", ahora())
                .update();
    }

    private static void validarCambio(Map<String, List<String>> permitidos, String actual, String nuevo) {
        if (!permitidos.getOrDefault(actual, List.of()).contains(nuevo)) {
            throw conflicto("Ese cambio de estado no es posible. Actualiza la página: puede que otra persona lo cambiara");
        }
    }

    private Timestamp ahora() {
        return Timestamp.from(clock.instant());
    }

    private static String limpiar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.strip();
    }

    private static ResponseStatusException conflicto(String mensaje) {
        return new ResponseStatusException(HttpStatus.CONFLICT, mensaje);
    }
}
