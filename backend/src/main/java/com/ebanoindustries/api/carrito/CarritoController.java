package com.ebanoindustries.api.carrito;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ebanoindustries.api.auth.SesionUsuario;
import com.ebanoindustries.api.carrito.CarritoDtos.CantidadRequest;
import com.ebanoindustries.api.carrito.CarritoDtos.ItemDto;
import com.ebanoindustries.api.carrito.CarritoDtos.UnirRequest;

import jakarta.validation.Valid;

/** Carrito del usuario con sesión. Todas las respuestas traen el carrito completo. */
@RestController
@RequestMapping("/api/carrito")
public class CarritoController {

    private final CarritoService carrito;

    public CarritoController(CarritoService carrito) {
        this.carrito = carrito;
    }

    @GetMapping
    public List<ItemDto> ver(@AuthenticationPrincipal SesionUsuario sesion) {
        return carrito.listar(sesion.id());
    }

    /** Suma al carrito de la cuenta el que el visitante armó en el navegador. */
    @PostMapping("/unir")
    public List<ItemDto> unir(@AuthenticationPrincipal SesionUsuario sesion, @Valid @RequestBody UnirRequest datos) {
        return carrito.unir(sesion.id(), datos.items());
    }

    /** Agrega el producto o cambia su cantidad. */
    @PutMapping("/{productoId}")
    public List<ItemDto> guardar(@AuthenticationPrincipal SesionUsuario sesion, @PathVariable Long productoId,
            @Valid @RequestBody CantidadRequest datos) {
        return carrito.guardar(sesion.id(), productoId, datos.cantidad());
    }

    @DeleteMapping("/{productoId}")
    public List<ItemDto> quitar(@AuthenticationPrincipal SesionUsuario sesion, @PathVariable Long productoId) {
        return carrito.quitar(sesion.id(), productoId);
    }
}
