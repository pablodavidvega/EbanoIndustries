package com.ebanoindustries.api.pedido;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import com.ebanoindustries.api.catalogo.CatalogoDtos.PageDto;
import com.ebanoindustries.api.pedido.PedidoDtos.PedidoDto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Peticiones y respuestas JSON del panel de pedidos. */
public final class PedidosAdminDtos {

    private PedidosAdminDtos() {
    }

    public record FilaPedidoDto(String codigo, String estado, BigDecimal total, int unidades, Instant creadoEn,
            String cliente, String ciudad, String instalacion) {
    }

    /** `conteos`: cuántos pedidos hay en cada estado, sin importar los filtros. */
    public record ListadoDto(PageDto<FilaPedidoDto> pagina, Map<String, Long> conteos, long porDevolver) {
    }

    public record ClienteDto(String nombre, String email, String telefono, String documento) {
    }

    /** `devolucion`: null, PENDIENTE o HECHA. `novedad` explica qué revisar. */
    public record PagoDto(Long id, String estado, String metodo, BigDecimal monto, String transaccionId,
            String devolucion, String novedad, Instant fecha) {
    }

    /** Datos internos de la instalación: el cliente no los ve. */
    public record TecnicoDto(String nombre, String telefono, String notas) {
    }

    /** `siguientes...` son los únicos cambios de estado que la API acepta en este momento. */
    public record PedidoAdminDto(PedidoDto pedido, ClienteDto cliente, TecnicoDto tecnico, List<String> siguientes,
            List<String> siguientesInstalacion, boolean sePuedeAgendar, boolean sePuedeSimularPago,
            List<PagoDto> pagos) {
    }

    /** La nota queda en el historial y la ve el cliente. */
    public record CambioEstadoRequest(
            @NotBlank(message = "Elige el estado") String estado,
            @Size(max = 500, message = "Máximo 500 caracteres") String nota) {
    }

    public record AgendarRequest(
            @NotNull(message = "Elige el día") LocalDate fecha,
            @NotBlank(message = "Elige la franja") @Size(max = 30, message = "Máximo 30 caracteres") String franja,
            @Size(max = 120, message = "Máximo 120 caracteres") String tecnicoNombre,
            @Pattern(regexp = "^$|^[+0-9 ()-]{7,20}$", message = "Escribe un teléfono válido") String tecnicoTelefono,
            @Size(max = 1000, message = "Máximo 1000 caracteres") String notas) {
    }

    public record FilaInstalacionDto(String codigo, String estado, String estadoPedido, LocalDate fecha, String franja,
            String tecnico, String cliente, String telefono, String direccion, String ciudad) {
    }
}
