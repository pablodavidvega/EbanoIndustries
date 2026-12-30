package com.ebanoindustries.api.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.ebanoindustries.api.usuario.Rol;
import com.ebanoindustries.api.usuario.Usuario;
import com.ebanoindustries.api.usuario.UsuarioRepository;

/**
 * Crea el primer administrador con ADMIN_EMAIL y ADMIN_PASSWORD.
 * Si el correo ya existe no lo toca: así nadie se vuelve administrador
 * por haberse registrado antes con ese correo.
 */
@Component
class AdminInicial implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInicial.class);

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final String email;
    private final String password;

    AdminInicial(UsuarioRepository usuarios, PasswordEncoder encoder, @Value("${app.admin.email}") String email,
            @Value("${app.admin.password}") String password) {
        this.usuarios = usuarios;
        this.encoder = encoder;
        this.email = AuthService.normalizar(email);
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isEmpty() || password.isEmpty()) {
            return;
        }
        usuarios.findByEmail(email).ifPresentOrElse(existente -> {
            if (existente.getRol() != Rol.ADMIN) {
                log.warn("El correo de ADMIN_EMAIL ya pertenece a un cliente; no se creó el administrador");
            }
        }, () -> {
            usuarios.save(new Usuario(email, encoder.encode(password), "Administrador", Rol.ADMIN, null));
            log.info("Administrador inicial creado");
        });
    }
}
