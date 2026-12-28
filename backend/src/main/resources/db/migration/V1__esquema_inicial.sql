-- =====================================================================
-- Ébano Industries · Esquema inicial
-- Documentación del modelo: ver EI.md, sección "Modelo de datos".
-- Montos en pesos colombianos (COP) con NUMERIC(14,2).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Usuarios y direcciones
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255),                       -- NULL si solo usa Google
    nombre          VARCHAR(120) NOT NULL,
    telefono        VARCHAR(30),
    documento       VARCHAR(30),                        -- cédula/NIT (lo pide PSE y la factura)
    rol             VARCHAR(20)  NOT NULL DEFAULT 'CLIENTE'
                    CHECK (rol IN ('CLIENTE', 'ADMIN')),
    proveedor_auth  VARCHAR(20)  NOT NULL DEFAULT 'LOCAL'
                    CHECK (proveedor_auth IN ('LOCAL', 'GOOGLE')),
    google_id       VARCHAR(255) UNIQUE,
    activo          BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    actualizado_en  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE direcciones (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id      BIGINT       NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    departamento    VARCHAR(80)  NOT NULL,
    ciudad          VARCHAR(80)  NOT NULL,
    direccion       VARCHAR(200) NOT NULL,
    detalle         VARCHAR(200),                       -- apto, torre, barrio
    telefono        VARCHAR(30),
    principal       BOOLEAN      NOT NULL DEFAULT FALSE,
    creado_en       TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_direcciones_usuario ON direcciones (usuario_id);

-- ---------------------------------------------------------------------
-- Catálogo
-- ---------------------------------------------------------------------
CREATE TABLE categorias (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre          VARCHAR(100) NOT NULL,
    slug            VARCHAR(120) NOT NULL UNIQUE,
    descripcion     TEXT,
    imagen_url      VARCHAR(500),
    padre_id        BIGINT REFERENCES categorias (id) ON DELETE SET NULL,  -- subcategorías
    orden           INT          NOT NULL DEFAULT 0,
    activa          BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE productos (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    categoria_id         BIGINT        NOT NULL REFERENCES categorias (id),
    nombre               VARCHAR(160)  NOT NULL,
    slug                 VARCHAR(180)  NOT NULL UNIQUE,
    sku                  VARCHAR(60)   NOT NULL UNIQUE,
    descripcion          TEXT,
    precio               NUMERIC(14,2) NOT NULL CHECK (precio >= 0),
    stock                INT           NOT NULL DEFAULT 0 CHECK (stock >= 0),
    material             VARCHAR(100),
    color                VARCHAR(60),
    ancho_cm             NUMERIC(7,2),
    alto_cm              NUMERIC(7,2),
    profundidad_cm       NUMERIC(7,2),
    peso_kg              NUMERIC(7,2),
    requiere_instalacion BOOLEAN       NOT NULL DEFAULT FALSE,
    destacado            BOOLEAN       NOT NULL DEFAULT FALSE,
    activo               BOOLEAN       NOT NULL DEFAULT TRUE,
    creado_en            TIMESTAMPTZ   NOT NULL DEFAULT now(),
    actualizado_en       TIMESTAMPTZ   NOT NULL DEFAULT now()
);
CREATE INDEX idx_productos_categoria ON productos (categoria_id) WHERE activo;

CREATE TABLE producto_imagenes (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    producto_id     BIGINT       NOT NULL REFERENCES productos (id) ON DELETE CASCADE,
    url             VARCHAR(500) NOT NULL,
    texto_alt       VARCHAR(200),
    orden           INT          NOT NULL DEFAULT 0
);
CREATE INDEX idx_imagenes_producto ON producto_imagenes (producto_id);

-- Ofertas del mes: precio especial por producto con vigencia
CREATE TABLE ofertas (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    producto_id     BIGINT        NOT NULL REFERENCES productos (id) ON DELETE CASCADE,
    precio_oferta   NUMERIC(14,2) NOT NULL CHECK (precio_oferta >= 0),
    fecha_inicio    TIMESTAMPTZ   NOT NULL,
    fecha_fin       TIMESTAMPTZ   NOT NULL,
    activa          BOOLEAN       NOT NULL DEFAULT TRUE,
    creado_en       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CHECK (fecha_fin > fecha_inicio)
);
CREATE INDEX idx_ofertas_vigencia ON ofertas (producto_id, fecha_inicio, fecha_fin) WHERE activa;

-- Banners del carrusel principal (administrables)
CREATE TABLE banners (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titulo          VARCHAR(160) NOT NULL,
    subtitulo       VARCHAR(255),
    imagen_url      VARCHAR(500) NOT NULL,
    imagen_movil_url VARCHAR(500),
    enlace          VARCHAR(500),
    texto_boton     VARCHAR(60),
    orden           INT          NOT NULL DEFAULT 0,
    activo          BOOLEAN      NOT NULL DEFAULT TRUE
);

-- ---------------------------------------------------------------------
-- Carrito (solo usuarios con sesión; el invitado lo guarda en el navegador)
-- ---------------------------------------------------------------------
CREATE TABLE carrito_items (
    usuario_id      BIGINT      NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    producto_id     BIGINT      NOT NULL REFERENCES productos (id) ON DELETE CASCADE,
    cantidad        INT         NOT NULL CHECK (cantidad > 0),
    agregado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, producto_id)
);

-- ---------------------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------------------
CREATE TABLE pedidos (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo               VARCHAR(20)   NOT NULL UNIQUE,   -- ej. EI-2027-000123, se usa para rastrear
    usuario_id           BIGINT        NOT NULL REFERENCES usuarios (id),
    estado               VARCHAR(30)   NOT NULL DEFAULT 'PENDIENTE_PAGO'
                         CHECK (estado IN ('PENDIENTE_PAGO', 'PAGADO', 'EN_PREPARACION',
                                           'DESPACHADO', 'ENTREGADO', 'CANCELADO')),
    subtotal             NUMERIC(14,2) NOT NULL,
    descuento            NUMERIC(14,2) NOT NULL DEFAULT 0,
    costo_envio          NUMERIC(14,2) NOT NULL DEFAULT 0,
    total                NUMERIC(14,2) NOT NULL,
    -- Copia de la dirección al momento de la compra (no cambia si el usuario edita sus direcciones)
    envio_nombre         VARCHAR(120)  NOT NULL,
    envio_telefono       VARCHAR(30)   NOT NULL,
    envio_departamento   VARCHAR(80)   NOT NULL,
    envio_ciudad         VARCHAR(80)   NOT NULL,
    envio_direccion      VARCHAR(200)  NOT NULL,
    envio_detalle        VARCHAR(200),
    notas                TEXT,
    creado_en            TIMESTAMPTZ   NOT NULL DEFAULT now(),
    actualizado_en       TIMESTAMPTZ   NOT NULL DEFAULT now()
);
CREATE INDEX idx_pedidos_usuario ON pedidos (usuario_id, creado_en DESC);
CREATE INDEX idx_pedidos_estado ON pedidos (estado);

CREATE TABLE pedido_items (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pedido_id            BIGINT        NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
    producto_id          BIGINT        REFERENCES productos (id) ON DELETE SET NULL,
    nombre_producto      VARCHAR(160)  NOT NULL,   -- copia: el histórico no cambia si se edita el producto
    sku                  VARCHAR(60)   NOT NULL,
    precio_unitario      NUMERIC(14,2) NOT NULL,
    cantidad             INT           NOT NULL CHECK (cantidad > 0),
    subtotal             NUMERIC(14,2) NOT NULL
);
CREATE INDEX idx_pedido_items_pedido ON pedido_items (pedido_id);

-- Línea de tiempo del rastreo del pedido
CREATE TABLE pedido_historial (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pedido_id       BIGINT      NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
    estado          VARCHAR(30) NOT NULL,
    nota            VARCHAR(500),
    usuario_id      BIGINT      REFERENCES usuarios (id),   -- quién hizo el cambio (admin o sistema = NULL)
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_pedido_historial_pedido ON pedido_historial (pedido_id, creado_en);

-- ---------------------------------------------------------------------
-- Pagos (Wompi · PSE)
-- ---------------------------------------------------------------------
CREATE TABLE pagos (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pedido_id        BIGINT        NOT NULL REFERENCES pedidos (id),
    proveedor        VARCHAR(20)   NOT NULL DEFAULT 'WOMPI',
    referencia       VARCHAR(80)   NOT NULL UNIQUE,      -- nuestra referencia enviada a Wompi
    transaccion_id   VARCHAR(80)   UNIQUE,               -- id de la transacción en Wompi
    metodo           VARCHAR(30),                        -- PSE, CARD, NEQUI...
    estado           VARCHAR(20)   NOT NULL DEFAULT 'PENDIENTE'
                     CHECK (estado IN ('PENDIENTE', 'APROBADO', 'RECHAZADO', 'ANULADO', 'ERROR')),
    monto            NUMERIC(14,2) NOT NULL,
    respuesta        JSONB,                              -- último payload recibido (auditoría)
    creado_en        TIMESTAMPTZ   NOT NULL DEFAULT now(),
    actualizado_en   TIMESTAMPTZ   NOT NULL DEFAULT now()
);
CREATE INDEX idx_pagos_pedido ON pagos (pedido_id);

-- ---------------------------------------------------------------------
-- Instalaciones
-- ---------------------------------------------------------------------
CREATE TABLE instalaciones (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pedido_id        BIGINT       NOT NULL UNIQUE REFERENCES pedidos (id) ON DELETE CASCADE,
    estado           VARCHAR(20)  NOT NULL DEFAULT 'PENDIENTE'
                     CHECK (estado IN ('PENDIENTE', 'AGENDADA', 'EN_CAMINO', 'INSTALADA', 'CANCELADA')),
    fecha_agendada   DATE,
    franja_horaria   VARCHAR(30),                        -- ej. "8:00 a. m. – 12:00 m."
    tecnico_nombre   VARCHAR(120),
    tecnico_telefono VARCHAR(30),
    notas            TEXT,
    creado_en        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    actualizado_en   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE instalacion_historial (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    instalacion_id   BIGINT      NOT NULL REFERENCES instalaciones (id) ON DELETE CASCADE,
    estado           VARCHAR(20) NOT NULL,
    nota             VARCHAR(500),
    usuario_id       BIGINT      REFERENCES usuarios (id),
    creado_en        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_instalacion_historial ON instalacion_historial (instalacion_id, creado_en);

-- ---------------------------------------------------------------------
-- Newsletter
-- ---------------------------------------------------------------------
CREATE TABLE suscriptores_newsletter (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email            VARCHAR(255) NOT NULL UNIQUE,
    activo           BOOLEAN      NOT NULL DEFAULT TRUE,
    acepta_datos     BOOLEAN      NOT NULL,              -- autorización Ley 1581 (Habeas Data)
    creado_en        TIMESTAMPTZ  NOT NULL DEFAULT now()
);
