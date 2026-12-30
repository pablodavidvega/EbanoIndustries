package com.ebanoindustries.api.auth;

import java.io.IOException;
import java.util.List;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.WebUtils;

import com.ebanoindustries.api.usuario.Usuario;
import com.ebanoindustries.api.usuario.UsuarioRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Identifica al usuario a partir de la cookie de sesión.
 * El rol y el estado se leen de la base en cada petición: si se desactiva una cuenta
 * o cambia su rol, se aplica de inmediato y no cuando venza el token.
 * Una cookie inválida se ignora (visitante anónimo).
 *
 * No lleva @Component a propósito: lo registra SecurityConfig, y así se ejecuta una sola vez.
 */
class SesionFilter extends OncePerRequestFilter {

    private final SesionService sesiones;
    private final UsuarioRepository usuarios;

    SesionFilter(SesionService sesiones, UsuarioRepository usuarios) {
        this.sesiones = sesiones;
        this.usuarios = usuarios;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Cookie cookie = WebUtils.getCookie(request, SesionService.COOKIE);
        if (cookie != null) {
            sesiones.leer(cookie.getValue())
                    .flatMap(usuarios::findById)
                    .filter(Usuario::isActivo)
                    .ifPresent(SesionFilter::autenticar);
        }
        chain.doFilter(request, response);
    }

    private static void autenticar(Usuario usuario) {
        SecurityContext contexto = SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
                new SesionUsuario(usuario.getId(), usuario.getEmail()), null,
                List.of(new SimpleGrantedAuthority("ROLE_" + usuario.getRol()))));
        SecurityContextHolder.setContext(contexto);
    }
}
