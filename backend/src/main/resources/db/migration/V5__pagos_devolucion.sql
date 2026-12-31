-- Pagos que hay que devolver a mano en Wompi (pago tardío sin stock, doble pago, pedido cancelado).
ALTER TABLE pagos ADD COLUMN devolucion VARCHAR(20) CHECK (devolucion IN ('PENDIENTE', 'HECHA'));
ALTER TABLE pagos ADD COLUMN novedad VARCHAR(300);   -- qué revisar, solo para el administrador
CREATE INDEX idx_pagos_por_devolver ON pagos (pedido_id) WHERE devolucion = 'PENDIENTE';
