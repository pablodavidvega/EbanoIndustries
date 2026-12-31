package com.ebanoindustries.api.pedido;

import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ebanoindustries.api.pedido.PedidosAdminDtos.PedidoAdminDto;

/**
 * SOLO DESARROLLO: marca un pedido como pagado para probar el panel sin Wompi.
 * Fuera del perfil "dev" esta ruta no existe. En producción un pedido solo se paga con el webhook de Wompi.
 */
@RestController
@Profile("dev")
@RequestMapping("/api/admin/pedidos/{codigo}/simular-pago")
class PagoSimuladoController {

    private final PedidosAdminService admin;

    PagoSimuladoController(PedidosAdminService admin) {
        this.admin = admin;
    }

    @PostMapping
    PedidoAdminDto simular(@PathVariable String codigo) {
        return admin.simularPago(codigo);
    }
}
