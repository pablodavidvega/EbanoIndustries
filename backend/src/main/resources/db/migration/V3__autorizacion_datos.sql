-- Habeas Data (Ley 1581): guarda cuándo el usuario autorizó el tratamiento de sus datos.
-- NULL = cuenta creada sin pasar por el registro (por ejemplo, el administrador inicial).
ALTER TABLE usuarios ADD COLUMN acepta_datos_en TIMESTAMPTZ;
