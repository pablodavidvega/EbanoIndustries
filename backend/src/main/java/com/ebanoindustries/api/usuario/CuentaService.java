package com.ebanoindustries.api.usuario;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ebanoindustries.api.usuario.CuentaDtos.DireccionDto;
import com.ebanoindustries.api.usuario.CuentaDtos.DireccionRequest;
import com.ebanoindustries.api.usuario.CuentaDtos.PerfilRequest;
import com.ebanoindustries.api.usuario.CuentaDtos.UsuarioDto;

/**
 * Perfil y direcciones del usuario con sesión.
 * El id del usuario siempre sale de la sesión, nunca de la petición: así nadie ve datos de otro.
 */
@Service
@Transactional
public class CuentaService {

    static final int MAX_DIRECCIONES = 10;

    private final UsuarioRepository usuarios;
    private final DireccionRepository direcciones;

    public CuentaService(UsuarioRepository usuarios, DireccionRepository direcciones) {
        this.usuarios = usuarios;
        this.direcciones = direcciones;
    }

    @Transactional(readOnly = true)
    public UsuarioDto obtener(Long usuarioId) {
        return UsuarioDto.de(usuarios.findById(usuarioId).orElseThrow());
    }

    public UsuarioDto actualizarPerfil(Long usuarioId, PerfilRequest datos) {
        Usuario usuario = usuarios.findById(usuarioId).orElseThrow();
        usuario.actualizarPerfil(datos.nombre().strip(), vacioANull(datos.telefono()), vacioANull(datos.documento()));
        return UsuarioDto.de(usuario);
    }

    @Transactional(readOnly = true)
    public List<DireccionDto> listarDirecciones(Long usuarioId) {
        return delUsuario(usuarioId).stream().map(DireccionDto::de).toList();
    }

    public DireccionDto crearDireccion(Long usuarioId, DireccionRequest datos) {
        List<Direccion> actuales = delUsuario(usuarioId);
        if (actuales.size() >= MAX_DIRECCIONES) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Puedes guardar hasta " + MAX_DIRECCIONES + " direcciones");
        }
        Direccion nueva = new Direccion(usuarioId);
        copiar(datos, nueva);
        // La primera dirección siempre es la principal
        if (datos.principal() || actuales.isEmpty()) {
            marcarPrincipal(nueva, actuales);
        }
        return DireccionDto.de(direcciones.save(nueva));
    }

    public DireccionDto actualizarDireccion(Long usuarioId, Long id, DireccionRequest datos) {
        List<Direccion> actuales = delUsuario(usuarioId);
        Direccion direccion = buscar(actuales, id);
        copiar(datos, direccion);
        // La principal no se puede desmarcar: se cambia marcando otra
        if (datos.principal()) {
            marcarPrincipal(direccion, actuales);
        }
        return DireccionDto.de(direccion);
    }

    public void eliminarDireccion(Long usuarioId, Long id) {
        List<Direccion> actuales = delUsuario(usuarioId);
        Direccion direccion = buscar(actuales, id);
        direcciones.delete(direccion);
        // Si se borra la principal, la más antigua de las que quedan toma su lugar
        if (direccion.isPrincipal()) {
            actuales.stream().filter(d -> d != direccion).findFirst().ifPresent(d -> d.setPrincipal(true));
        }
    }

    private List<Direccion> delUsuario(Long usuarioId) {
        return direcciones.findByUsuarioIdOrderByPrincipalDescIdAsc(usuarioId);
    }

    private static Direccion buscar(List<Direccion> propias, Long id) {
        return propias.stream().filter(d -> d.getId().equals(id)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "La dirección no existe"));
    }

    private static void marcarPrincipal(Direccion elegida, List<Direccion> todas) {
        todas.forEach(d -> d.setPrincipal(false));
        elegida.setPrincipal(true);
    }

    private static void copiar(DireccionRequest datos, Direccion destino) {
        destino.actualizar(datos.departamento().strip(), datos.ciudad().strip(), datos.direccion().strip(),
                vacioANull(datos.detalle()), vacioANull(datos.telefono()));
    }

    private static String vacioANull(String texto) {
        return texto == null || texto.isBlank() ? null : texto.strip();
    }
}
