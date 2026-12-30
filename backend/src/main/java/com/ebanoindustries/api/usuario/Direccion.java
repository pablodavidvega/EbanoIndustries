package com.ebanoindustries.api.usuario;

import java.time.Instant;

import org.hibernate.annotations.CreationTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Dirección de envío guardada por un usuario. */
@Entity
@Table(name = "direcciones")
public class Direccion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, updatable = false)
    private Long usuarioId;

    @Column(nullable = false, length = 80)
    private String departamento;

    @Column(nullable = false, length = 80)
    private String ciudad;

    @Column(nullable = false, length = 200)
    private String direccion;

    /** Apartamento, torre, barrio. */
    @Column(length = 200)
    private String detalle;

    @Column(length = 30)
    private String telefono;

    @Column(nullable = false)
    private boolean principal;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant creadoEn;

    protected Direccion() {
    }

    public Direccion(Long usuarioId) {
        this.usuarioId = usuarioId;
    }

    public void actualizar(String departamento, String ciudad, String direccion, String detalle, String telefono) {
        this.departamento = departamento;
        this.ciudad = ciudad;
        this.direccion = direccion;
        this.detalle = detalle;
        this.telefono = telefono;
    }

    public void setPrincipal(boolean principal) {
        this.principal = principal;
    }

    public Long getId() {
        return id;
    }

    public String getDepartamento() {
        return departamento;
    }

    public String getCiudad() {
        return ciudad;
    }

    public String getDireccion() {
        return direccion;
    }

    public String getDetalle() {
        return detalle;
    }

    public String getTelefono() {
        return telefono;
    }

    public boolean isPrincipal() {
        return principal;
    }
}
