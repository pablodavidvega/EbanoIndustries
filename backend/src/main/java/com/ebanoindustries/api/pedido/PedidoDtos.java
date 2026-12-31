package com.ebanoindustries.api.pedido;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Peticiones y respuestas JSON de los pedidos. */
public final class PedidoDtos {

    private PedidoDtos() {
    }

    /**
     * Los productos salen del carrito de la cuenta y los precios del catálogo.
     * `totalEsperado` es el total que vio el cliente: solo se compara, nunca se cobra.
     */
    public record CrearPedidoRequest(
            @NotNull(message = "Elige una dirección de envío") Long direccionId,
            @NotBlank(message = "Escribe quién recibe") @Size(max = 120, message = "Máximo 120 caracteres") String nombre,
            @NotBlank(message = "Escribe un teléfono de contacto")
            @Pattern(regexp = "^$|^[+0-9 ()-]{7,20}$", message = "Escribe un teléfono válido") String telefono,
            @Size(max = 500, message = "Máximo 500 caracteres") String notas,
            @NotNull BigDecimal totalEsperado) {
    }

    public record PedidoResumenDto(String codigo, String estado, BigDecimal total, int unidades, Instant creadoEn) {
    }

    public record PedidoItemDto(String nombre, String sku, BigDecimal precioUnitario, int cantidad,
            BigDecimal subtotal) {
    }

    public record EnvioDto(String nombre, String telefono, String departamento, String ciudad, String direccion,
            String detalle) {
    }

    public record HistorialDto(String estado, String nota, Instant fecha) {
    }

    /** `subtotal` es a precio normal; `descuento` es lo que restan las ofertas. */
    public record PedidoDto(String codigo, String estado, BigDecimal subtotal, BigDecimal descuento,
            BigDecimal costoEnvio, BigDecimal total, EnvioDto envio, String notas, Instant creadoEn, Instant venceEn,
            List<PedidoItemDto> items, List<HistorialDto> historial) {
    }
}
