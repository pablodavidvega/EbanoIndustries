package com.ebanoindustries.api.usuario;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.ebanoindustries.api.auth.SesionUsuario;
import com.ebanoindustries.api.usuario.CuentaDtos.DireccionDto;
import com.ebanoindustries.api.usuario.CuentaDtos.DireccionRequest;
import com.ebanoindustries.api.usuario.CuentaDtos.PerfilRequest;
import com.ebanoindustries.api.usuario.CuentaDtos.UsuarioDto;

import jakarta.validation.Valid;

/** Perfil y direcciones. Requiere sesión (ver SecurityConfig). */
@RestController
@RequestMapping("/api/cuenta")
public class CuentaController {

    private final CuentaService cuenta;

    public CuentaController(CuentaService cuenta) {
        this.cuenta = cuenta;
    }

    @PutMapping("/perfil")
    public UsuarioDto actualizarPerfil(@AuthenticationPrincipal SesionUsuario sesion,
            @Valid @RequestBody PerfilRequest datos) {
        return cuenta.actualizarPerfil(sesion.id(), datos);
    }

    @GetMapping("/direcciones")
    public List<DireccionDto> direcciones(@AuthenticationPrincipal SesionUsuario sesion) {
        return cuenta.listarDirecciones(sesion.id());
    }

    @PostMapping("/direcciones")
    @ResponseStatus(HttpStatus.CREATED)
    public DireccionDto crear(@AuthenticationPrincipal SesionUsuario sesion,
            @Valid @RequestBody DireccionRequest datos) {
        return cuenta.crearDireccion(sesion.id(), datos);
    }

    @PutMapping("/direcciones/{id}")
    public DireccionDto actualizar(@AuthenticationPrincipal SesionUsuario sesion, @PathVariable Long id,
            @Valid @RequestBody DireccionRequest datos) {
        return cuenta.actualizarDireccion(sesion.id(), id, datos);
    }

    @DeleteMapping("/direcciones/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@AuthenticationPrincipal SesionUsuario sesion, @PathVariable Long id) {
        cuenta.eliminarDireccion(sesion.id(), id);
    }
}
