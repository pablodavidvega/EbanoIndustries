-- Plazo para pagar: al cumplirse, el pedido se cancela y el stock reservado se devuelve.
ALTER TABLE pedidos ADD COLUMN vence_en TIMESTAMPTZ;
CREATE INDEX idx_pedidos_por_vencer ON pedidos (vence_en) WHERE estado = 'PENDIENTE_PAGO';

-- Consecutivo del código público (EI-2027-000123)
CREATE SEQUENCE pedidos_codigo_seq;
