-- =====================================================================
-- Datos de demostración (SOLO perfil "dev").
-- Migración repetible: se vuelve a aplicar cada vez que este archivo cambia.
-- Es idempotente: actualiza por slug y nunca borra pedidos ni usuarios.
-- =====================================================================

-- Categorías ----------------------------------------------------------
INSERT INTO categorias (nombre, slug, descripcion, orden) VALUES
    ('Salas',      'salas',      'Sofás, sillas y mesas de centro para reunir a los tuyos.', 1),
    ('Comedores',  'comedores',  'Mesas y sillas para compartir cada comida.',               2),
    ('Alcobas',    'alcobas',    'Camas, mesas de noche y cómodas para descansar mejor.',    3),
    ('Oficina',    'oficina',    'Escritorios y sillas para trabajar con comodidad.',        4),
    ('Exterior',   'exterior',   'Muebles resistentes para terrazas, balcones y jardines.',  5),
    ('Decoración', 'decoracion', 'Espejos, repisas y detalles que completan tus espacios.',  6)
ON CONFLICT (slug) DO UPDATE SET
    nombre = EXCLUDED.nombre,
    descripcion = EXCLUDED.descripcion,
    orden = EXCLUDED.orden,
    activa = TRUE;

-- Productos -----------------------------------------------------------
INSERT INTO productos (categoria_id, nombre, slug, sku, descripcion, precio, stock, material, color,
                       ancho_cm, alto_cm, profundidad_cm, peso_kg, requiere_instalacion, destacado)
SELECT c.id, p.nombre, p.slug, p.sku, p.descripcion, p.precio, p.stock, p.material, p.color,
       p.ancho, p.alto, p.profundidad, p.peso, p.instalacion, p.destacado
FROM (VALUES
    ('salas', 'Sofá Milán 3 puestos', 'sofa-milan-3-puestos', 'SAL-001',
     'Sofá de líneas rectas con cojines de espuma de alta densidad y tapizado en tela antifluidos. Patas en madera maciza de roble.',
     3490000, 8, 'Roble y tela antifluidos', 'Arena', 220, 85, 95, 62, FALSE, TRUE),
    ('salas', 'Sofá Seccional Toscana', 'sofa-seccional-toscana', 'SAL-002',
     'Seccional en L con chaise longue reversible. Ideal para salas amplias y tardes de cine en familia.',
     5890000, 4, 'Pino y lino', 'Gris piedra', 290, 88, 170, 95, TRUE, TRUE),
    ('salas', 'Sillón Lounge Nogal', 'sillon-lounge-nogal', 'SAL-003',
     'Sillón de descanso con estructura en nogal y asiento capitoneado. Una pieza protagonista para cualquier rincón.',
     1690000, 10, 'Nogal y cuero sintético', 'Coñac', 78, 92, 84, 24, FALSE, FALSE),
    ('salas', 'Mesa de Centro Ébano', 'mesa-centro-ebano', 'SAL-004',
     'Mesa de centro con tapa en chapilla de ébano y base escultural. Incluye bandeja inferior.',
     890000, 15, 'Chapilla de ébano', 'Ébano', 110, 40, 60, 18, FALSE, FALSE),

    ('comedores', 'Comedor Nogal 6 puestos', 'comedor-nogal-6-puestos', 'COM-001',
     'Mesa rectangular en nogal macizo con seis sillas tapizadas. Acabado en laca mate resistente al calor.',
     4250000, 5, 'Nogal macizo', 'Nogal', 180, 76, 90, 85, TRUE, TRUE),
    ('comedores', 'Comedor Redondo Aurora 4 puestos', 'comedor-redondo-aurora', 'COM-002',
     'Mesa redonda con base de pedestal y cuatro sillas de respaldo curvo. Perfecto para espacios pequeños.',
     2690000, 7, 'Roble y fresno', 'Roble claro', 110, 76, 110, 48, TRUE, FALSE),
    ('comedores', 'Silla Comedor Lisboa', 'silla-comedor-lisboa', 'COM-003',
     'Silla con asiento tapizado y respaldo en rejilla natural. Se vende por unidad.',
     420000, 40, 'Haya y rejilla natural', 'Miel', 46, 82, 52, 6, FALSE, FALSE),
    ('comedores', 'Bife Aparador Sevilla', 'bife-aparador-sevilla', 'COM-004',
     'Aparador de cuatro puertas con entrepaños internos y frente acanalado.',
     1980000, 6, 'Roble y MDF enchapado', 'Roble', 160, 80, 45, 52, TRUE, FALSE),

    ('alcobas', 'Cama Roble Queen', 'cama-roble-queen', 'ALC-001',
     'Cama queen con cabecero tapizado y base en roble macizo. Incluye tendido de tablillas.',
     2180000, 9, 'Roble macizo', 'Roble', 168, 110, 212, 70, TRUE, TRUE),
    ('alcobas', 'Cama King Siena', 'cama-king-siena', 'ALC-002',
     'Cama king con cabecero alto capitoneado y mesas de noche integradas.',
     3390000, 3, 'Pino y terciopelo', 'Verde oliva', 230, 130, 220, 95, TRUE, FALSE),
    ('alcobas', 'Mesa de Noche Bruma', 'mesa-noche-bruma', 'ALC-003',
     'Mesa de noche con un cajón de cierre lento y entrepaño abierto.',
     490000, 25, 'Fresno', 'Natural', 50, 55, 40, 12, FALSE, FALSE),
    ('alcobas', 'Cómoda Valencia 6 cajones', 'comoda-valencia', 'ALC-004',
     'Cómoda amplia con seis cajones sobre correderas metálicas y tiradores en cuero.',
     1590000, 6, 'Roble y MDF enchapado', 'Roble', 140, 80, 45, 58, TRUE, FALSE),

    ('oficina', 'Escritorio Ébano Pro', 'escritorio-ebano-pro', 'OFI-001',
     'Escritorio con pasacables oculto, cajón organizador y superficie amplia para dos pantallas.',
     1390000, 12, 'Chapilla de ébano y acero', 'Ébano', 150, 75, 70, 38, TRUE, TRUE),
    ('oficina', 'Silla Ergonómica Atlas', 'silla-ergonomica-atlas', 'OFI-002',
     'Silla con soporte lumbar ajustable, apoyabrazos 4D y espaldar en malla transpirable.',
     1150000, 18, 'Malla y aluminio', 'Negro', 66, 120, 66, 19, FALSE, FALSE),
    ('oficina', 'Biblioteca Modular Norte', 'biblioteca-modular-norte', 'OFI-003',
     'Biblioteca de cinco niveles con módulos combinables. Se fija a la pared por seguridad.',
     1290000, 8, 'Roble y acero', 'Roble', 100, 190, 35, 45, TRUE, FALSE),

    ('exterior', 'Juego Terraza Caribe', 'juego-terraza-caribe', 'EXT-001',
     'Sofá de dos puestos, dos sillas y mesa de centro en fibra sintética resistente al sol y la lluvia.',
     3790000, 4, 'Aluminio y fibra sintética', 'Arena', 150, 80, 75, 55, FALSE, TRUE),
    ('exterior', 'Asoleadora Brisa', 'asoleadora-brisa', 'EXT-002',
     'Asoleadora reclinable en cinco posiciones con ruedas para moverla fácilmente.',
     980000, 10, 'Teca', 'Teca', 65, 35, 195, 22, FALSE, FALSE),
    ('exterior', 'Mesa Exterior Teca 6 puestos', 'mesa-exterior-teca', 'EXT-003',
     'Mesa de exterior en teca tratada con aceites naturales. Resiste la intemperie.',
     2490000, 3, 'Teca', 'Teca', 180, 75, 90, 50, TRUE, FALSE),

    ('decoracion', 'Espejo Redondo Sol', 'espejo-redondo-sol', 'DEC-001',
     'Espejo de 80 cm con marco en madera tallada a mano.',
     590000, 14, 'Madera tallada', 'Miel', 80, 80, 4, 9, TRUE, FALSE),
    ('decoracion', 'Repisa Flotante Trío', 'repisa-flotante-trio', 'DEC-002',
     'Set de tres repisas flotantes con herrajes ocultos.',
     260000, 30, 'Roble', 'Roble', 60, 4, 20, 5, TRUE, FALSE),
    ('decoracion', 'Lámpara de Pie Arco', 'lampara-pie-arco', 'DEC-003',
     'Lámpara de pie con brazo en arco, base de mármol y pantalla de lino.',
     740000, 9, 'Acero, mármol y lino', 'Dorado', 40, 190, 120, 16, FALSE, FALSE)
) AS p(categoria, nombre, slug, sku, descripcion, precio, stock, material, color,
       ancho, alto, profundidad, peso, instalacion, destacado)
JOIN categorias c ON c.slug = p.categoria
ON CONFLICT (slug) DO UPDATE SET
    categoria_id = EXCLUDED.categoria_id,
    nombre = EXCLUDED.nombre,
    sku = EXCLUDED.sku,
    descripcion = EXCLUDED.descripcion,
    precio = EXCLUDED.precio,
    stock = EXCLUDED.stock,
    material = EXCLUDED.material,
    color = EXCLUDED.color,
    ancho_cm = EXCLUDED.ancho_cm,
    alto_cm = EXCLUDED.alto_cm,
    profundidad_cm = EXCLUDED.profundidad_cm,
    peso_kg = EXCLUDED.peso_kg,
    requiere_instalacion = EXCLUDED.requiere_instalacion,
    destacado = EXCLUDED.destacado,
    activo = TRUE,
    actualizado_en = now();

-- Ofertas del mes (se recrean para los productos de demo) ---------------
DELETE FROM ofertas
WHERE producto_id IN (SELECT id FROM productos WHERE sku ~ '^(SAL|COM|ALC|OFI|EXT|DEC)-[0-9]{3}$');

INSERT INTO ofertas (producto_id, precio_oferta, fecha_inicio, fecha_fin)
SELECT pr.id, o.precio_oferta, now() - interval '1 day', now() + interval '90 days'
FROM (VALUES
    ('sofa-milan-3-puestos',   2790000),
    ('cama-roble-queen',       1850000),
    ('sillon-lounge-nogal',    1390000),
    ('comedor-redondo-aurora', 2290000),
    ('juego-terraza-caribe',   3190000),
    ('espejo-redondo-sol',      470000)
) AS o(slug, precio_oferta)
JOIN productos pr ON pr.slug = o.slug;
