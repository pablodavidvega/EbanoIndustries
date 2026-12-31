package com.ebanoindustries.api.pedido;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ebanoindustries.api.pedido.PedidoDtos.RastreoDto;
import com.ebanoindustries.api.pedido.PedidoDtos.RastreoRequest;

import jakarta.validation.Valid;

/**
 * Rastreo sin iniciar sesión, con el código del pedido y el correo de la compra.
 * Es POST y no GET para que el correo no quede en la URL, el historial ni los registros del servidor.
 */
@RestController
@RequestMapping("/api/rastreo")
public class RastreoController {

    private final PedidoService pedidos;

    public RastreoController(PedidoService pedidos) {
        this.pedidos = pedidos;
    }

    @PostMapping
    public RastreoDto rastrear(@Valid @RequestBody RastreoRequest datos) {
        return pedidos.rastrear(datos.codigo(), datos.email());
    }
}
