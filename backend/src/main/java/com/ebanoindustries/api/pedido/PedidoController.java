package com.ebanoindustries.api.pedido;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.ebanoindustries.api.auth.SesionUsuario;
import com.ebanoindustries.api.pedido.PedidoDtos.CrearPedidoRequest;
import com.ebanoindustries.api.pedido.PedidoDtos.PedidoDto;
import com.ebanoindustries.api.pedido.PedidoDtos.PedidoResumenDto;

import jakarta.validation.Valid;

/** Pedidos del usuario con sesión. */
@RestController
@RequestMapping("/api/pedidos")
public class PedidoController {

    private final PedidoService pedidos;

    public PedidoController(PedidoService pedidos) {
        this.pedidos = pedidos;
    }

    /** Convierte el carrito de la cuenta en un pedido pendiente de pago. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PedidoDto crear(@AuthenticationPrincipal SesionUsuario sesion,
            @Valid @RequestBody CrearPedidoRequest datos) {
        return pedidos.crear(sesion.id(), datos);
    }

    @GetMapping
    public List<PedidoResumenDto> listar(@AuthenticationPrincipal SesionUsuario sesion) {
        return pedidos.listar(sesion.id());
    }

    @GetMapping("/{codigo}")
    public PedidoDto ver(@AuthenticationPrincipal SesionUsuario sesion, @PathVariable String codigo) {
        return pedidos.obtener(sesion.id(), codigo);
    }

    @PostMapping("/{codigo}/cancelar")
    public PedidoDto cancelar(@AuthenticationPrincipal SesionUsuario sesion, @PathVariable String codigo) {
        return pedidos.cancelar(sesion.id(), codigo);
    }
}
