# EI · Documentación de Ébano Industries

Documento vivo del proyecto. Se actualiza con cada cambio que se sube a `dev`.

**Repositorio:** https://github.com/pablodavidvega/EbanoIndustries
**Ramas:** `dev` (trabajo diario, cada cambio se sube aquí) → `main` (versión estable).

---

## 1. Visión

Tienda en línea de muebles con una interfaz inspirada en tugo.co: navegación por categorías, navbar fijo, banner principal, ofertas y un flujo de compra simple. La identidad visual es propia, con un estilo editorial: fondo blanco, títulos serif, fotografía cálida y un acento de marca.

Se toman de Tugo los **patrones de UX** (estructura, navegación, flujos), no su marca: logo, fotos y textos son de Ébano.

### Alcance de la primera versión (MVP)

| Área | Incluye |
|---|---|
| Roles | Cliente y administrador |
| Cuenta | Registro e inicio de sesión con correo, inicio de sesión con Google |
| Catálogo | Listado por categoría, detalle de producto, buscador, ofertas del mes |
| Compra | Carrito, checkout, pago con **PSE** (Wompi) |
| Postventa | Rastreo de pedido, rastreo de instalación, correos de cada cambio de estado |
| Contacto | Botón de WhatsApp, línea de atención, newsletter |
| Layout | Navbar fijo con scroll, banner principal, footer (redes, línea de atención, información, categorías) |

---

## 2. Stack tecnológico

| Capa | Tecnología | Versión |
|---|---|---|
| Frontend | Next.js (App Router, Turbopack) + React + TypeScript | 16.5 / 19.3 |
| Estilos | Tailwind CSS | 4.3 |
| Backend | Java + Spring Boot (Web MVC, Data JPA, Validation, Actuator) | 21 / 4.2.1 |
| Base de datos | PostgreSQL | 17 |
| Migraciones | Flyway | incluido en Spring Boot |
| Build backend | Maven Wrapper (`mvnw`), no hace falta instalar Maven | 3.10 |
| Pagos | Wompi (PSE, tarjetas, Nequi) | paso 5 |
| Correo transaccional | Spring Mail + Resend/SendGrid | paso 6 |
| Newsletter | Brevo o Mailchimp | paso 7 |
| Imágenes | Cloudinary | paso 3 |
| CI | GitHub Actions (`.github/workflows/ci.yml`) | — |

### Despliegue previsto
- Frontend: Vercel
- Backend: Railway o Render con Docker
- Base de datos: Neon o Supabase (PostgreSQL administrado, con backups)

---

## 3. Estructura del repositorio

```
EbanoIndustries/
├── frontend/                 Next.js
│   └── src/
│       ├── app/              rutas (App Router): /, /categoria/[slug], /producto/[slug],
│       │                     /buscar, /ofertas, not-found, error
│       ├── components/
│       │   ├── layout/       Navbar, CategoryLinks, Footer, NewsletterForm, WhatsAppButton
│       │   ├── catalog/      ProductListing, SortSelect, Pagination, PageHeader (+ Breadcrumbs)
│       │   ├── product/      ProductCard, ProductImage, ProductGallery
│       │   ├── ui/           SectionTitle
│       │   └── icons.tsx     íconos SVG
│       └── lib/
│           ├── api.ts        cliente de la API con caché (solo servidor)
│           ├── catalogo.ts   tipos y utilidades compartidas (servidor y navegador)
│           ├── site.ts       configuración del sitio (contacto, redes, enlaces)
│           └── format.ts     precios COP, fechas, medidas
├── backend/                  Spring Boot
│   └── src/main/
│       ├── java/com/ebanoindustries/api/
│       │   ├── catalogo/     entidades, repositorios, CatalogoService, CatalogoController
│       │   ├── config/       CorsConfig, ClockConfig
│       │   └── health/       HealthController
│       └── resources/
│           ├── application.yml       configuración base
│           ├── application-dev.yml   perfil dev (agrega los datos de demo)
│           ├── db/migration/         migraciones Flyway (V1 esquema, V2 búsqueda)
│           └── db/dev-data/          R__datos_demo.sql (solo perfil dev)
├── docker-compose.yml        PostgreSQL local
├── .env.example              variables de la base local
└── EI.md                     este documento
```

---

## 4. Cómo correr el proyecto

Requisitos: Java 21, Node 20 o superior, Docker Desktop.

```bash
# 1. Base de datos (puerto 5433 para no chocar con otro Postgres local)
docker compose up -d

# 2. Backend → http://localhost:8080
cd backend
./mvnw spring-boot:run          # Windows: .\mvnw.cmd spring-boot:run
                                # usa el perfil "dev": carga 6 categorías, 21 productos y 6 ofertas de demo

# 3. Frontend → http://localhost:3000
cd frontend
npm install
npm run dev
```

| Comando | Qué hace |
|---|---|
| `./mvnw test` | Pruebas del backend (necesita la base de Docker arriba) |
| `npm run lint` | ESLint del frontend |
| `npm run build` | Build de producción del frontend |
| `docker compose down` | Apaga la base (los datos se conservan en el volumen `ebano_ebano-pgdata`) |

### Endpoints disponibles
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado de la API |
| GET | `/actuator/health` | Estado detallado (incluye la base de datos) |
| GET | `/api/categorias` | Categorías activas, en orden |
| GET | `/api/categorias/{slug}` | Una categoría (404 si no existe) |
| GET | `/api/productos` | Listado paginado con filtros (ver abajo) |
| GET | `/api/productos/{slug}` | Ficha completa: galería, medidas, oferta vigente (404 si no existe) |

Parámetros de `/api/productos` (todos opcionales y combinables):

| Parámetro | Ejemplo | Descripción |
|---|---|---|
| `categoria` | `salas` | Slug de la categoría (incluye sus subcategorías) |
| `q` | `mesa teca` | Búsqueda por palabras en nombre, descripción, material y categoría. Ignora tildes y mayúsculas |
| `ofertas` | `true` | Solo productos con oferta vigente |
| `orden` | `precio-asc` | `relevancia` (por defecto), `nuevos`, `precio-asc`, `precio-desc`, `nombre` |
| `page` / `size` | `0` / `12` | Página (desde 0) y tamaño (máximo 48) |

Los errores siguen el estándar RFC 9457 (`application/problem+json`), con el mensaje en `detail`.

> **Nota:** el orden por precio usa el precio normal, no el de oferta.

### Variables de entorno del backend
| Variable | Por defecto | Uso |
|---|---|---|
| `DB_HOST` | `localhost` | Host de PostgreSQL |
| `DB_PORT` | `5433` | Puerto |
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` | `ebano` / `ebano` / `ebano_dev` | Credenciales (solo desarrollo) |
| `PORT` | `8080` | Puerto de la API |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Orígenes del frontend, separados por coma |
| `SPRING_PROFILES_ACTIVE` | (ninguno) | **Nunca** usar `dev` en producción: cargaría los datos de demo |

### Variables de entorno del frontend
| Variable | Uso |
|---|---|
| `API_URL` | URL de la API vista desde el servidor de Next (si no está, usa `NEXT_PUBLIC_API_URL`) |
| `NEXT_PUBLIC_API_URL` | URL pública de la API (ver `frontend/.env.example`). Por defecto `http://localhost:8080` |

### Caché del catálogo en el frontend
- Las consultas usan `"use cache"` con `cacheLife("minutes")` y la etiqueta `catalogo`. Un cambio en el catálogo se ve en pocos minutos. Cuando exista el panel de administración, se invalidará al instante con `revalidateTag("catalogo")`.
- Si la API falla, el error **no se guarda en caché**. El menú y los listados se muestran vacíos hasta el siguiente intento, y la ficha de producto muestra la página de error con "Reintentar".
- Las páginas con `params` o `searchParams` leen esos valores dentro de `<Suspense>`. Así el header, el footer y los encabezados se prerenderizan y solo el listado se carga al pedir la página.

---

## 5. Mapa de pantallas

### Públicas
| Ruta | Pantalla | Contenido |
|---|---|---|
| `/` | Inicio | Banner principal, beneficios, categorías, ofertas del mes, newsletter |
| `/categoria/[slug]` | Listado por categoría | Filtros (precio, material, color), orden, paginación |
| `/buscar?q=` | Resultados de búsqueda | Mismo listado que categoría |
| `/ofertas` | Ofertas del mes | Productos con oferta vigente |
| `/producto/[slug]` | Detalle de producto | Galería, precio u oferta, medidas, material, instalación, agregar al carrito, consultar por WhatsApp |
| `/carrito` | Carrito | Ítems, cantidades, subtotal |
| `/checkout` | Checkout | Datos de envío, resumen, pago PSE |
| `/checkout/resultado` | Resultado del pago | Aprobado, rechazado o pendiente |
| `/rastreo` | Rastrear pedido | Código de pedido + correo → línea de tiempo del pedido y de la instalación |
| `/ingresar`, `/registro` | Acceso | Correo y contraseña, botón de Google |
| `/recuperar` | Recuperar contraseña | |
| `/nosotros`, `/envios`, `/garantia`, `/terminos`, `/privacidad` | Información | Páginas estáticas. La de privacidad es obligatoria por la Ley 1581 (Habeas Data) |

### Cliente (requiere sesión)
| Ruta | Pantalla |
|---|---|
| `/cuenta` | Perfil y direcciones |
| `/cuenta/pedidos` | Historial de pedidos |
| `/cuenta/pedidos/[codigo]` | Detalle con línea de tiempo del pedido y de la instalación |

### Administrador (rol ADMIN)
| Ruta | Pantalla |
|---|---|
| `/admin` | Resumen: ventas, pedidos pendientes, instalaciones del día |
| `/admin/productos` | CRUD de productos e imágenes |
| `/admin/categorias` | CRUD de categorías |
| `/admin/ofertas` | Ofertas del mes con fechas de vigencia |
| `/admin/banners` | Banners del inicio |
| `/admin/pedidos` | Lista y cambio de estado de pedidos |
| `/admin/instalaciones` | Agenda, técnico asignado y cambio de estado |
| `/admin/usuarios` | Clientes y administradores |
| `/admin/newsletter` | Suscriptores (exportar CSV) |

### Componentes globales
Ver la sección 7, Sistema de diseño → Componentes.

---

## 6. Modelo de datos

Migración: `backend/src/main/resources/db/migration/V1__esquema_inicial.sql`

```
usuarios ──< direcciones
usuarios ──< carrito_items >── productos
usuarios ──< pedidos ──< pedido_items >── productos
                pedidos ──< pedido_historial
                pedidos ──< pagos
                pedidos ──1 instalaciones ──< instalacion_historial
categorias ──< productos ──< producto_imagenes
categorias ──< categorias (subcategorías)
productos ──< ofertas
banners, suscriptores_newsletter (independientes)
```

| Tabla | Propósito | Notas |
|---|---|---|
| `usuarios` | Clientes y administradores | `rol` CLIENTE/ADMIN; `proveedor_auth` LOCAL/GOOGLE; `password_hash` es NULL si solo usa Google; `documento` lo pide PSE |
| `direcciones` | Direcciones guardadas del cliente | `principal` marca la predeterminada |
| `categorias` | Categorías del menú | `slug` para la URL; `padre_id` permite subcategorías |
| `productos` | Catálogo | Precio en COP, stock, medidas en cm, `requiere_instalacion`, `destacado` |
| `producto_imagenes` | Galería del producto | `orden` define la imagen principal |
| `ofertas` | Ofertas del mes | Precio especial con `fecha_inicio` y `fecha_fin` |
| `banners` | Carrusel del inicio | Imagen de escritorio y de móvil, administrable |
| `carrito_items` | Carrito del usuario con sesión | El invitado lo guarda en el navegador y se une al iniciar sesión |
| `pedidos` | Orden de compra | `codigo` público para rastreo (ej. `EI-2027-000123`); copia de la dirección de envío |
| `pedido_items` | Líneas del pedido | Copia el nombre, SKU y precio para que el histórico no cambie |
| `pedido_historial` | Línea de tiempo del rastreo | Un registro por cada cambio de estado |
| `pagos` | Transacciones con Wompi | `referencia` propia, `transaccion_id` de Wompi, `respuesta` JSONB para auditoría |
| `instalaciones` | Instalación del pedido | Fecha, franja horaria, técnico |
| `instalacion_historial` | Línea de tiempo de la instalación | |
| `suscriptores_newsletter` | Newsletter | `acepta_datos` guarda la autorización de Habeas Data |

### Estados

**Pedido:** `PENDIENTE_PAGO → PAGADO → EN_PREPARACION → DESPACHADO → ENTREGADO` (o `CANCELADO`)

**Pago:** `PENDIENTE → APROBADO | RECHAZADO | ANULADO | ERROR`

**Instalación:** `PENDIENTE → AGENDADA → EN_CAMINO → INSTALADA` (o `CANCELADA`)

### Reglas de diseño del modelo
- Los montos son `NUMERIC(14,2)` en el SQL y `BigDecimal` en Java. Nunca `double`.
- El esquema solo cambia con una nueva migración Flyway (`V2__...sql`). Hibernate está en `ddl-auto: validate`.
- Un pedido pasa a `PAGADO` **solo** cuando llega el webhook de Wompi con la firma verificada, nunca por lo que diga el frontend.
- Cada cambio de estado de pedido o instalación inserta una fila en su historial y envía un correo al cliente.

---

## 7. Sistema de diseño

Estilo **editorial**: fondo blanco, mucho espacio en blanco, fotografía de ambiente cálida, títulos serif grandes y centrados, esquinas rectas, bordes finos y sin sombras pesadas.

Tokens en `frontend/src/app/globals.css`.

### Colores
| Token | Hex | Uso |
|---|---|---|
| `tinta` | `#050505` | Texto principal, botón oscuro, barra superior |
| `gris` | `#6b6b6b` | Texto secundario |
| `linea` | `#e6e6e6` | Bordes finos y divisores |
| `niebla` | `#f6f5f3` | Fondos sutiles (newsletter) |
| `acento` | `#9c6b3e` | **Color de marca**: banners, etiquetas de descuento, "Ofertas" |
| `acento-oscuro` | `#7a5230` | Hover sobre el acento |
| `acento-claro` | `#f3ebe2` | Fondos suaves con el acento |

> El acento es provisional (roble). Para cambiar el color de marca solo se editan las tres variables `--color-acento*`.

### Tipografía
- **Cormorant Garamond** (`font-serif`): títulos de bloque (~48 px, centrados), nombres de producto, logo.
- **Jost** (`font-sans`): texto y navegación. El menú de categorías va en mayúsculas pequeñas (13 px) con espaciado amplio.
- Tamaño base: 16 px en móvil y 17 px desde tablet. Los textos pequeños en mayúsculas van entre 10 y 13 px; nunca por debajo de 10 px.
- Números alineados (`lining-nums`) en todo el sitio, porque la serif trae por defecto números de estilo antiguo.

### Formas y sombras
- Radio 0 en todo el sitio: los tokens `--radius-*` están en 0. Solo el botón de WhatsApp es redondo.
- Bordes de 1 px (`border-linea`) en lugar de sombras.
- `shadow-fina`: línea bajo el header fijo al hacer scroll.
- `shadow-flotante`: solo para el botón de WhatsApp.

### Fotografía
- Hero a sangre completa con foto de ambiente de luz cálida y tonos dorados.
- Las fotos de producto son **lifestyle** (el mueble en un espacio real), en proporción 4:5.
- Mientras no haya fotos se usa la utilidad `foto-calida` (degradado dorado).

### Movimiento
- Curva `ease-suave` (`cubic-bezier(0.22, 1, 0.36, 1)`).
- Fotos: zoom lento (1,2 s) al pasar el mouse. En la tarjeta de producto aparece desde abajo la franja "Ver producto".
- Enlaces: subrayado fino animado (`subrayado`).
- Header: la barra superior se va con el scroll normal. El header fijo **mantiene siempre su alto**; al bajar solo aparece la línea inferior y el logo se reduce con `transform`.
  > No cambies el alto del header según el scroll. Mueve la página, el scroll cruza el umbral una y otra vez y el header tiembla (bug corregido el 2026-12-28).
- Se respeta `prefers-reduced-motion`.

### Utilidades propias
| Clase | Uso |
|---|---|
| `boton` + `boton-oscuro` / `boton-claro` / `boton-linea` | Botones rectos, mayúsculas pequeñas, borde fino |
| `subrayado` | Subrayado animado de enlaces |
| `carrusel` | Fila con scroll horizontal (categorías en móvil) |
| `foto-calida` | Relleno de foto provisional |

### Componentes
- **Barra superior** delgada (negra): promoción a la izquierda; Rastrear pedido, Asesoría (WhatsApp) y Mi cuenta a la derecha.
- **Header**: teléfono a la izquierda, logo centrado, iconos lineales pequeños (buscar, cuenta, carrito) a la derecha. El buscador se despliega bajo el header.
- **Menú de categorías** centrado bajo el logo, con "Ofertas" en el color de acento. En móvil se vuelve un **carrusel horizontal**, y el menú hamburguesa abre un panel lateral.
- **SectionTitle** (`components/ui`): antetítulo en acento + título serif centrado.
- **ProductCard**: foto 4:5, etiqueta de descuento en acento (y "Agotado" si no hay stock), texto centrado.
- **ProductListing**: barra con el total y el selector de orden, grilla de 2 columnas en móvil y 4 en escritorio, paginación y estado vacío. Se usa en categoría, búsqueda y ofertas.
- **Ficha de producto**: galería con miniaturas, migas de pan, precio y oferta con fecha de vigencia, disponibilidad, botón de WhatsApp con el producto y la referencia, tabla de especificaciones y "También te puede gustar".
- **Footer**: bloque de newsletter, marca y redes, categorías, información y línea de atención.
- **WhatsApp**: botón flotante abajo a la derecha.

---

## 8. Hoja de ruta

| Paso | Contenido | Estado |
|---|---|---|
| 1 | Mapa de pantallas y modelo de datos | ✅ Hecho |
| 2 | Esqueleto: Spring Boot con `/api/health`, Next.js con navbar y footer, Postgres en Docker, CI | ✅ Hecho |
| 3 | Catálogo: categorías, listado, detalle, buscador, ofertas (API + pantallas) | ✅ Hecho |
| 4 | Autenticación: correo y Google, roles, Spring Security + JWT | Pendiente |
| 5 | Carrito y checkout con Wompi (PSE) en sandbox | Pendiente |
| 6 | Rastreo de pedido e instalación, correos, panel de administración | Pendiente |
| 7 | Newsletter, contenido estático, despliegue a staging | Pendiente |

---

## 9. Bitácora de cambios

### 2026-12-28
- Repositorio creado y conectado a GitHub, rama `dev` para el trabajo diario.
- **Paso 1:** mapa de pantallas y modelo de datos (este documento).
- **Paso 2:**
  - Backend Spring Boot 4.2.1 (Java 21) con `/api/health`, CORS y la migración `V1__esquema_inicial.sql` (15 tablas).
  - Frontend Next.js 16 con el sistema de diseño en tonos madera: navbar fijo animado, banner principal, beneficios, categorías, tarjetas de producto (datos de demostración), footer con newsletter y botón de WhatsApp.
  - PostgreSQL 17 en Docker (puerto 5433).
  - CI en GitHub Actions para frontend y backend.

- **Rediseño editorial** del frontend con el estilo definido por el usuario: fondo blanco, texto #050505, títulos Cormorant Garamond centrados, navegación en Jost, esquinas rectas, sin sombras pesadas, barra superior con enlaces de servicio, logo centrado, categorías en mayúsculas pequeñas (carrusel en móvil), hero a sangre completa y menú lateral en móvil.

- **Paso 3, catálogo:**
  - Backend: entidades JPA, `CatalogoService` y endpoints de categorías y productos con filtros, búsqueda, orden y paginación.
  - Migración `V2__busqueda_catalogo.sql`: `unaccent`, `pg_trgm`, función `f_unaccent` e índices.
  - Datos de demo en el perfil `dev`: 6 categorías, 21 productos y 6 ofertas.
  - 10 pruebas de integración nuevas; 12 en total, todas pasan.
  - Frontend: páginas de categoría, búsqueda, ofertas y detalle de producto, más 404 y página de error. El inicio, el menú y el footer leen de la API con caché. Se eliminó `demo.ts`.
- **Corrección:** el header temblaba cuando el scroll estaba cerca del tope. Ahora mantiene un alto constante.
- **Texto más grande:** base de 17 px desde tablet, menú y etiquetas en mayúsculas de 13 px.

### Pendientes conocidos
- **Definir el color de marca** (hoy es roble `#9c6b3e`, provisional).
- **Fotografías reales**: el hero, las categorías y los productos usan rellenos dorados provisionales.
- Reemplazar en `frontend/src/lib/site.ts` el número de WhatsApp, el teléfono, el correo y las redes (están marcados con TODO).
- El botón "Agregar al carrito" está deshabilitado hasta el paso 5.
- Las fotos de producto se cargarán desde el panel de administración (paso 6) con Cloudinary. `next.config.ts` ya permite `res.cloudinary.com`.
- El formulario de newsletter todavía no envía datos (paso 7).
