-- =====================================================================
-- Búsqueda del catálogo: sin tildes y tolerante a errores de escritura
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- unaccent() no es IMMUTABLE, por eso no se puede indexar directamente.
-- Este envoltorio fija el diccionario y sí se puede usar en índices.
CREATE OR REPLACE FUNCTION f_unaccent(text)
    RETURNS text
    LANGUAGE sql
    IMMUTABLE PARALLEL SAFE STRICT
AS $$
    SELECT public.unaccent('public.unaccent'::regdictionary, $1)
$$;

-- Índices trigram para búsquedas con LIKE '%texto%'
CREATE INDEX idx_productos_nombre_busqueda
    ON productos USING gin (f_unaccent(lower(nombre)) gin_trgm_ops);

CREATE INDEX idx_categorias_nombre_busqueda
    ON categorias USING gin (f_unaccent(lower(nombre)) gin_trgm_ops);

-- Ordenamientos frecuentes del listado
CREATE INDEX idx_productos_precio ON productos (precio) WHERE activo;
CREATE INDEX idx_productos_creado ON productos (creado_en DESC) WHERE activo;
