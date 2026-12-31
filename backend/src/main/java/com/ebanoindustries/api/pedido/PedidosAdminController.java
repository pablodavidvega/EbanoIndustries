package com.ebanoindustries.api.pedido;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ebanoindustries.api.auth.SesionUsuario;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.AgendarRequest;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.CambioEstadoRequest;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.FilaInstalacionDto;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.ListadoDto;
import com.ebanoindustries.api.pedido.PedidosAdminDtos.PedidoAdminDto;

import jakarta.validation.Valid;

/** Panel de pedidos e instalaciones. SecurityConfig exige el rol ADMIN en /api/admin/**. */
@RestController
@RequestMapping("/api/admin")
public class PedidosAdminController {

    private final PedidosAdminService admin;

    public PedidosAdminController(PedidosAdminService admin) {
        this.admin = admin;
    }

    @GetMapping("/pedidos")
    public ListadoDto listar(@RequestParam(defaultValue = "") String estado, @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "false") boolean porDevolver, @RequestParam(defaultValue = "0") int page) {
        return admin.listar(estado, q, porDevolver, page);
    }

    @GetMapping("/pedidos/{codigo}")
    public PedidoAdminDto ver(@PathVariable String codigo) {
        return admin.obtener(codigo);
    }

    @PostMapping("/pedidos/{codigo}/estado")
    public PedidoAdminDto cambiarEstado(@AuthenticationPrincipal SesionUsuario sesion, @PathVariable String codigo,
            @Valid @RequestBody CambioEstadoRequest datos) {
        return admin.cambiarEstado(sesion.id(), codigo, datos);
    }

    /** Agenda la instalación o cambia su fecha, franja o técnico. */
    @PutMapping("/pedidos/{codigo}/instalacion")
    public PedidoAdminDto agendar(@AuthenticationPrincipal SesionUsuario sesion, @PathVariable String codigo,
            @Valid @RequestBody AgendarRequest datos) {
        return admin.agendar(sesion.id(), codigo, datos);
    }

    @PostMapping("/pedidos/{codigo}/instalacion/estado")
    public PedidoAdminDto cambiarInstalacion(@AuthenticationPrincipal SesionUsuario sesion,
            @PathVariable String codigo, @Valid @RequestBody CambioEstadoRequest datos) {
        return admin.cambiarInstalacion(sesion.id(), codigo, datos);
    }

    /** El dinero se devuelve en Wompi; aquí solo se deja constancia. */
    @PostMapping("/pedidos/{codigo}/pagos/{pagoId}/devuelto")
    public PedidoAdminDto marcarDevuelto(@PathVariable String codigo, @PathVariable Long pagoId) {
        return admin.marcarDevuelto(codigo, pagoId);
    }

    /** Instalaciones sin terminar: primero las que faltan por agendar y luego por fecha. */
    @GetMapping("/instalaciones")
    public List<FilaInstalacionDto> instalaciones() {
        return admin.instalacionesActivas();
    }
}
