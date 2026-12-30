package com.ebanoindustries.api.auth;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ebanoindustries.api.auth.AuthDtos.LoginRequest;
import com.ebanoindustries.api.auth.AuthDtos.RegistroRequest;
import com.ebanoindustries.api.usuario.CuentaDtos.UsuarioDto;
import com.ebanoindustries.api.usuario.CuentaService;

import jakarta.validation.Valid;

/** Registro, inicio y cierre de sesión. La sesión viaja en una cookie httpOnly. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService auth;
    private final SesionService sesiones;
    private final CuentaService cuenta;

    public AuthController(AuthService auth, SesionService sesiones, CuentaService cuenta) {
        this.auth = auth;
        this.sesiones = sesiones;
        this.cuenta = cuenta;
    }

    /** Crea la cuenta y deja la sesión iniciada. */
    @PostMapping("/registro")
    public ResponseEntity<UsuarioDto> registro(@Valid @RequestBody RegistroRequest datos) {
        return conSesion(HttpStatus.CREATED, auth.registrar(datos));
    }

    @PostMapping("/login")
    public ResponseEntity<UsuarioDto> login(@Valid @RequestBody LoginRequest datos) {
        return conSesion(HttpStatus.OK, auth.iniciarSesion(datos));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, sesiones.cerrar().toString()).build();
    }

    /** Usuario con la sesión actual (401 si no hay). */
    @GetMapping("/me")
    public UsuarioDto yo(@AuthenticationPrincipal SesionUsuario sesion) {
        return cuenta.obtener(sesion.id());
    }

    private ResponseEntity<UsuarioDto> conSesion(HttpStatus estado, UsuarioDto usuario) {
        return ResponseEntity.status(estado)
                .header(HttpHeaders.SET_COOKIE, sesiones.abrir(usuario.id()).toString())
                .body(usuario);
    }
}
