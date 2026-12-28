package com.ebanoindustries.api.catalogo;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "productos")
public class Producto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id", nullable = false)
    private Categoria categoria;

    @Column(nullable = false, length = 160)
    private String nombre;

    @Column(nullable = false, unique = true, length = 180)
    private String slug;

    @Column(nullable = false, unique = true, length = 60)
    private String sku;

    @Column(columnDefinition = "text")
    private String descripcion;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal precio;

    @Column(nullable = false)
    private int stock;

    @Column(length = 100)
    private String material;

    @Column(length = 60)
    private String color;

    @Column(precision = 7, scale = 2)
    private BigDecimal anchoCm;

    @Column(precision = 7, scale = 2)
    private BigDecimal altoCm;

    @Column(precision = 7, scale = 2)
    private BigDecimal profundidadCm;

    @Column(precision = 7, scale = 2)
    private BigDecimal pesoKg;

    @Column(nullable = false)
    private boolean requiereInstalacion;

    @Column(nullable = false)
    private boolean destacado;

    @Column(nullable = false)
    private boolean activo = true;

    @Column(nullable = false, insertable = false, updatable = false)
    private Instant creadoEn;

    @Column(nullable = false, insertable = false)
    private Instant actualizadoEn;

    protected Producto() {
    }

    public Long getId() {
        return id;
    }

    public Categoria getCategoria() {
        return categoria;
    }

    public String getNombre() {
        return nombre;
    }

    public String getSlug() {
        return slug;
    }

    public String getSku() {
        return sku;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public BigDecimal getPrecio() {
        return precio;
    }

    public int getStock() {
        return stock;
    }

    public String getMaterial() {
        return material;
    }

    public String getColor() {
        return color;
    }

    public BigDecimal getAnchoCm() {
        return anchoCm;
    }

    public BigDecimal getAltoCm() {
        return altoCm;
    }

    public BigDecimal getProfundidadCm() {
        return profundidadCm;
    }

    public BigDecimal getPesoKg() {
        return pesoKg;
    }

    public boolean isRequiereInstalacion() {
        return requiereInstalacion;
    }

    public boolean isDestacado() {
        return destacado;
    }

    public boolean isActivo() {
        return activo;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }
}
