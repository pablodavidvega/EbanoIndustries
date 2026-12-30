package com.ebanoindustries.api.auth;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.http.ResponseCookie;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

/**
 * Crea y lee la cookie de sesión.
 * La cookie guarda un JWT firmado que solo contiene el id del usuario y la fecha de vencimiento.
 */
@Service
public class SesionService {

    public static final String COOKIE = "ebano_sesion";

    private final JwtEncoder encoder;
    private final JwtDecoder decoder;
    private final AuthProperties props;
    private final Clock clock;

    public SesionService(AuthProperties props, Clock clock) {
        SecretKey clave = new SecretKeySpec(props.jwtSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(clave));
        this.decoder = NimbusJwtDecoder.withSecretKey(clave).macAlgorithm(MacAlgorithm.HS256).build();
        this.props = props;
        this.clock = clock;
    }

    /** Cookie para iniciar sesión. */
    public ResponseCookie abrir(Long usuarioId) {
        Instant ahora = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(usuarioId.toString())
                .issuedAt(ahora)
                .expiresAt(ahora.plus(props.sessionDuration()))
                .build();
        String token = encoder
                .encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
        return cookie(token, props.sessionDuration());
    }

    /** Cookie vacía y vencida: el navegador borra la sesión. */
    public ResponseCookie cerrar() {
        return cookie("", Duration.ZERO);
    }

    /** Id del usuario, o vacío si el token es falso, está dañado o venció. */
    public Optional<Long> leer(String token) {
        try {
            return Optional.of(Long.valueOf(decoder.decode(token).getSubject()));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    private ResponseCookie cookie(String valor, Duration duracion) {
        return ResponseCookie.from(COOKIE, valor)
                .httpOnly(true) // JavaScript no puede leerla
                .secure(props.cookieSecure())
                .sameSite("Lax") // otros sitios no pueden enviarla en un POST (protege de CSRF)
                .path("/")
                .maxAge(duracion)
                .build();
    }
}
