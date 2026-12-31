package com.ebanoindustries.api.pedido;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/** Cada minuto cancela los pedidos que no se pagaron a tiempo y devuelve su stock. */
@Configuration
@EnableScheduling
public class PedidosVencidos {

    private final PedidoService pedidos;

    public PedidosVencidos(PedidoService pedidos) {
        this.pedidos = pedidos;
    }

    @Scheduled(fixedDelayString = "PT1M", initialDelayString = "PT10S")
    void cancelar() {
        while (pedidos.vencerSiguiente()) {
            // Sigue hasta que no quede ninguno vencido
        }
    }
}
