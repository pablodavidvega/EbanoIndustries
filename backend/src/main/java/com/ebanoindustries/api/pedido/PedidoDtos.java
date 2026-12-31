package com.ebanoindustries.api.pedido;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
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

    /** null si el pedido no lleva instalación o aún no se ha programado. `fecha` es el día agendado. */
    public record InstalacionDto(String estado, LocalDate fecha, String franja, List<HistorialDto> historial) {
    }

    public record RastreoRequest(
            @NotBlank(message = "Escribe el código del pedido") @Size(max = 20, message = "Revisa el código") String codigo,
            @NotBlank(message = "Escribe el correo de la compra") @Size(max = 255, message = "Revisa el correo") String email) {
    }

    public record RastreoItemDto(String nombre, int cantidad) {
    }

    /** Lo que ve cualquiera con el código y el correo: sin dirección, teléfono ni valores. */
    public record RastreoDto(String codigo, String estado, Instant creadoEn, List<RastreoItemDto> items,
            List<HistorialDto> historial, InstalacionDto instalacion) {
    }

    /**
     * `subtotal` es a precio normal; `descuento` es lo que restan las ofertas.
     * `pago` es el estado de la última transacción que llegó a Wompi (null si no hay).
     */
    public record PedidoDto(String codigo, String estado, BigDecimal subtotal, BigDecimal descuento,
            BigDecimal costoEnvio, BigDecimal total, EnvioDto envio, String notas, Instant creadoEn, Instant venceEn,
            List<PedidoItemDto> items, List<HistorialDto> historial, InstalacionDto instalacion, String pago) {
    }
}
