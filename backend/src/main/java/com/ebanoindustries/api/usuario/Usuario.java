package com.ebanoindustries.api.usuario;

import java.time.Instant;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Cliente o administrador. Las columnas de Google (proveedor_auth, google_id)
 * se agregarán aquí cuando exista ese inicio de sesión; hoy la base usa LOCAL por defecto.
 */
@Entity
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Siempre en minúsculas y sin espacios. */
    @Column(nullable = false, unique = true)
    private String email;

    /** NULL si la cuenta solo usa Google. */
    private String passwordHash;

    @Column(nullable = false, length = 120)
    private String nombre;

    @Column(length = 30)
    private String telefono;

    /** Cédula o NIT: lo pide PSE. */
    @Column(length = 30)
    private String documento;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Rol rol = Rol.CLIENTE;

    @Column(nullable = false)
    private boolean activo = true;

    /** Momento en que autorizó el tratamiento de sus datos (Habeas Data). */
    private Instant aceptaDatosEn;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant creadoEn;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant actualizadoEn;

    protected Usuario() {
    }

    public Usuario(String email, String passwordHash, String nombre, Rol rol, Instant aceptaDatosEn) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.nombre = nombre;
        this.rol = rol;
        this.aceptaDatosEn = aceptaDatosEn;
    }

    public void actualizarPerfil(String nombre, String telefono, String documento) {
        this.nombre = nombre;
        this.telefono = telefono;
        this.documento = documento;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getNombre() {
        return nombre;
    }

    public String getTelefono() {
        return telefono;
    }

    public String getDocumento() {
        return documento;
    }

    public Rol getRol() {
        return rol;
    }

    public boolean isActivo() {
        return activo;
    }
}
