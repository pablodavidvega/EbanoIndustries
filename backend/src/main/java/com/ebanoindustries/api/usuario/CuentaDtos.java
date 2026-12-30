package com.ebanoindustries.api.usuario;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Datos que entran y salen de /api/cuenta. Nunca incluyen la contraseña. */
public final class CuentaDtos {

    private static final String TELEFONO = "^$|^[+0-9 ()-]{7,20}$";

    private CuentaDtos() {
    }

    public record UsuarioDto(Long id, String email, String nombre, String telefono, String documento, Rol rol) {

        public static UsuarioDto de(Usuario u) {
            return new UsuarioDto(u.getId(), u.getEmail(), u.getNombre(), u.getTelefono(), u.getDocumento(),
                    u.getRol());
        }
    }

    public record PerfilRequest(
            @NotBlank(message = "Escribe tu nombre") @Size(max = 120, message = "Máximo 120 caracteres") String nombre,
            @Pattern(regexp = TELEFONO, message = "Escribe un teléfono válido") String telefono,
            @Pattern(regexp = "^$|^[0-9A-Za-z.-]{5,30}$", message = "Escribe un documento válido") String documento) {
    }

    public record DireccionDto(Long id, String departamento, String ciudad, String direccion, String detalle,
            String telefono, boolean principal) {

        static DireccionDto de(Direccion d) {
            return new DireccionDto(d.getId(), d.getDepartamento(), d.getCiudad(), d.getDireccion(), d.getDetalle(),
                    d.getTelefono(), d.isPrincipal());
        }
    }

    public record DireccionRequest(
            @NotBlank(message = "Elige el departamento") @Size(max = 80, message = "Máximo 80 caracteres") String departamento,
            @NotBlank(message = "Escribe la ciudad") @Size(max = 80, message = "Máximo 80 caracteres") String ciudad,
            @NotBlank(message = "Escribe la dirección") @Size(max = 200, message = "Máximo 200 caracteres") String direccion,
            @Size(max = 200, message = "Máximo 200 caracteres") String detalle,
            @Pattern(regexp = TELEFONO, message = "Escribe un teléfono válido") String telefono,
            boolean principal) {
    }
}
