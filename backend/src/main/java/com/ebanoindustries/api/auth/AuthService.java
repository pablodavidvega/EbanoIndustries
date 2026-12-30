package com.ebanoindustries.api.auth;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.Locale;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.ebanoindustries.api.auth.AuthDtos.LoginRequest;
import com.ebanoindustries.api.auth.AuthDtos.RegistroRequest;
import com.ebanoindustries.api.usuario.CuentaDtos.UsuarioDto;
import com.ebanoindustries.api.usuario.Rol;
import com.ebanoindustries.api.usuario.Usuario;
import com.ebanoindustries.api.usuario.UsuarioRepository;

/** Registro e inicio de sesión con correo y contraseña. */
@Service
public class AuthService {

    /** BCrypt solo admite 72 bytes (una tilde o una ñ ocupan 2). */
    private static final int MAX_BYTES_PASSWORD = 72;

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final Clock clock;
    private final String hashFalso;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder encoder, Clock clock) {
        this.usuarios = usuarios;
        this.encoder = encoder;
        this.clock = clock;
        this.hashFalso = encoder.encode("sin-usuario");
    }

    /** Siempre crea un CLIENTE: el rol no se puede enviar en la petición. */
    public UsuarioDto registrar(RegistroRequest datos) {
        if (datos.password().getBytes(StandardCharsets.UTF_8).length > MAX_BYTES_PASSWORD) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La contraseña es demasiado larga");
        }
        String email = normalizar(datos.email());
        if (usuarios.existsByEmail(email)) {
            throw correoEnUso();
        }
        try {
            return UsuarioDto.de(usuarios.saveAndFlush(new Usuario(email, encoder.encode(datos.password()),
                    datos.nombre().strip(), Rol.CLIENTE, clock.instant())));
        } catch (DataIntegrityViolationException e) {
            // Dos registros simultáneos con el mismo correo
            throw correoEnUso();
        }
    }

    /** El mismo mensaje para correo o contraseña incorrectos: no revela qué correos existen. */
    public UsuarioDto iniciarSesion(LoginRequest datos) {
        Usuario usuario = usuarios.findByEmail(normalizar(datos.email())).orElse(null);
        // Si no hay cuenta se compara igual contra un hash falso, para que la respuesta tarde lo mismo
        String hash = usuario == null || usuario.getPasswordHash() == null ? hashFalso : usuario.getPasswordHash();
        boolean coincide = encoder.matches(datos.password(), hash);
        if (hash.equals(hashFalso) || !coincide || !usuario.isActivo()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos");
        }
        return UsuarioDto.de(usuario);
    }

    static String normalizar(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    private static ResponseStatusException correoEnUso() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe una cuenta con este correo");
    }
}
