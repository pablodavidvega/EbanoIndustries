# EI · Documentación de Ébano Industries

Documento vivo del proyecto. Se actualiza con cada cambio que se sube a `dev`.

**Repositorio:** https://github.com/pablodavidvega/EbanoIndustries
**Ramas:** `dev` (trabajo diario, cada cambio se sube aquí) → `main` (versión estable).

> **¿Retomando el trabajo?** Empieza por la [sección 10](#10-para-retomar).

---

> **📱 Importante: todo debe funcionar bien en celular.** La versión responsive no es un ajuste final: cada pantalla nueva se diseña y se prueba en móvil, tablet y escritorio antes de subirla. Ver [Responsive](#responsive) en la sección 7.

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
| Backend | Java + Spring Boot (Web MVC, Data JPA, Validation, Security, Actuator) | 21 / 4.2.1 |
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
│       │                     /buscar, /ofertas, /ingresar, /registro, /cuenta, /cuenta/pedidos/[codigo],
│       │                     /admin, /admin/pedidos/[codigo], /admin/instalaciones,
│       │                     /carrito, /checkout, /checkout/resultado/[codigo], /rastreo,
│       │                     not-found, error
│       ├── components/
│       │   ├── layout/       Navbar, CategoryLinks, CuentaLink, CarritoLink, Footer, NewsletterForm, WhatsAppButton
│       │   ├── catalog/      ProductListing, SortSelect, Pagination, PageHeader (+ Breadcrumbs)
│       │   ├── product/      ProductCard, ProductImage, ProductGallery
│       │   ├── carrito/      Carrito, AgregarAlCarrito, Cantidad, IniciarCarrito, useLineasCarrito
│       │   ├── pedido/       Checkout, CancelarPedido, Seguimiento, DetallePedido, RastreoForm, PagarPedido, ResultadoPago
│       │   ├── admin/        AccionesPedido, InstalacionAdmin, PagosAdmin, useAccion
│       │   ├── cuenta/       Acceso, AccesoForm, PerfilForm, Direcciones, CerrarSesion
│       │   ├── ui/           SectionTitle, Campo (+ Aviso)
│       │   └── icons.tsx     íconos SVG
│       └── lib/
│           ├── api.ts        cliente de la API con caché (solo servidor)
│           ├── catalogo.ts   tipos y utilidades compartidas (servidor y navegador)
│           ├── sesion.ts     usuario con sesión (solo servidor)
│           ├── pedido.ts     tipos y estados de los pedidos
│           ├── usuario.ts    tipos de la cuenta, departamentos, leerVolver
│           ├── carrito.ts    carrito en localStorage y sincronización con la cuenta (navegador)
│           ├── enviar.ts     llamadas a la API (navegador)
│           ├── site.ts       configuración del sitio (contacto, redes, enlaces)
│           └── format.ts     precios COP, fechas, medidas
├── backend/                  Spring Boot
│   └── src/main/
│       ├── java/com/ebanoindustries/api/
│       │   ├── catalogo/     entidades, repositorios, CatalogoService, CatalogoController
│       │   ├── auth/         registro, sesión (JWT en cookie), permisos, administrador inicial
│       │   ├── carrito/      CarritoService, CarritoController (tabla carrito_items)
│       │   ├── pago/         PagoController, PagoService, ClienteWompi, FirmaWompi, WompiProperties
│       │   ├── pedido/       PedidoService, PedidoController, RastreoController, PedidosVencidos (tarea cada minuto),
│       │   │                 PedidosAdminService y PedidosAdminController (panel), PagoSimuladoController (solo dev)
│       │   ├── usuario/      Usuario, Direccion, CuentaService, CuentaController
│       │   ├── config/       ClockConfig, ErroresValidacion
│       │   └── health/       HealthController
│       └── resources/
│           ├── application.yml       configuración base
│           ├── application-dev.yml   perfil dev (agrega los datos de demo)
│           ├── db/migration/         migraciones Flyway (V1 esquema, V2 búsqueda, V3 habeas data, V4 vencimiento de pedidos)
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
./mvnw spring-boot:run          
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
| POST | `/api/auth/registro` | Crea un cliente e inicia sesión |
| POST | `/api/auth/login` | Inicia sesión |
| POST | `/api/auth/logout` | Cierra sesión |
| GET | `/api/auth/me` | Usuario actual (401 si no hay sesión) |
| PUT | `/api/cuenta/perfil` | Cambia nombre, teléfono y documento 🔒 |
| GET / POST | `/api/cuenta/direcciones` | Lista o crea direcciones (máximo 10) 🔒 |
| PUT / DELETE | `/api/cuenta/direcciones/{id}` | Edita o elimina una dirección propia 🔒 |
| GET | `/api/carrito` | Carrito de la cuenta: `[{id, cantidad}]` 🔒 |
| POST | `/api/carrito/unir` | Une el carrito del navegador con el de la cuenta 🔒 |
| PUT / DELETE | `/api/carrito/{productoId}` | Fija la cantidad (agrega si no estaba) o quita el producto 🔒 |
| GET / POST | `/api/pedidos` | Lista los pedidos propios o crea uno con el carrito de la cuenta 🔒 |
| GET | `/api/pedidos/{codigo}` | Detalle con productos, entrega e historial 🔒 |
| POST | `/api/pedidos/{codigo}/cancelar` | Cancela un pedido sin pagar y devuelve el stock 🔒 |
| POST | `/api/pedidos/{codigo}/pago` | Registra un intento y devuelve el formulario firmado para Wompi 🔑 |
| POST | `/api/pedidos/{codigo}/pago/verificar` | Le pregunta a Wompi por la transacción y actualiza el pedido 🔑 |
| POST | `/api/pagos/wompi/eventos` | Webhook de Wompi. Público: solo vale si la firma es correcta |
| POST | `/api/rastreo` | Estado de un pedido con su código y el correo de la compra (sin sesión) |
| GET | `/api/admin/pedidos` | Lista con `estado`, `q`, `porDevolver` y `page`, más el conteo por estado 🔑 |
| GET | `/api/admin/pedidos/{codigo}` | Detalle con cliente, técnico y cambios permitidos 🔑 |
| POST | `/api/admin/pedidos/{codigo}/estado` | Cambia el estado del pedido, con nota 🔑 |
| PUT | `/api/admin/pedidos/{codigo}/instalacion` | Agenda la instalación o cambia fecha, franja o técnico 🔑 |
| POST | `/api/admin/pedidos/{codigo}/instalacion/estado` | Avanza la instalación 🔑 |
| GET | `/api/admin/instalaciones` | Instalaciones por agendar y próximas 🔑 |
| POST | `/api/admin/pedidos/{codigo}/simular-pago` | **Solo perfil `dev`**: marca el pedido como pagado 🔑 |
| POST | `/api/admin/pedidos/{codigo}/pagos/{pagoId}/devuelto` | Deja constancia de una devolución hecha en Wompi 🔑 |
| — | `/api/admin/**` | Todo lo demás está reservado para el rol ADMIN 🔑 |

🔒 requiere sesión · 🔑 requiere rol ADMIN

Parámetros de `/api/productos` (todos opcionales y combinables):

| Parámetro | Ejemplo | Descripción |
|---|---|---|
| `categoria` | `salas` | Slug de la categoría (incluye sus subcategorías) |
| `q` | `mesa teca` | Búsqueda por palabras en nombre, descripción, material y categoría. Ignora tildes y mayúsculas |
| `ofertas` | `true` | Solo productos con oferta vigente |
| `ids` | `1,2,3` | Solo esos productos. Los que no existen o están inactivos se omiten. Lo usa el carrito |
| `orden` | `precio-asc` | `relevancia` (por defecto), `nuevos`, `precio-asc`, `precio-desc`, `nombre` |
| `page` / `size` | `0` / `12` | Página (desde 0) y tamaño (máximo 48) |

Los errores siguen el estándar RFC 9457 (`application/problem+json`), con el mensaje en `detail`. Si falla la validación de un formulario, `errores` trae el mensaje de cada campo.

> **Nota:** el orden por precio usa el precio normal, no el de oferta.

### Variables de entorno del backend
| Variable | Por defecto | Uso |
|---|---|---|
| `DB_HOST` | `localhost` | Host de PostgreSQL |
| `DB_PORT` | `5433` | Puerto |
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` | `ebano` / `ebano` / `ebano_dev` | Credenciales (solo desarrollo) |
| `PORT` | `8080` | Puerto de la API |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Orígenes del frontend, separados por coma |
| `JWT_SECRET` | (ninguno; en `dev` hay una de prueba) | Clave para firmar las sesiones. **Obligatoria en producción**, mínimo 32 caracteres. Si se cambia, todos deben volver a ingresar |
| `COOKIE_SECURE` | `true` (`false` en `dev`) | La cookie de sesión solo viaja por HTTPS |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | (ninguno; en `dev` hay uno de prueba) | Primer administrador. Se crea al arrancar si ese correo no existe |
| `PEDIDOS_PLAZO_PAGO` | `1h` | Tiempo para pagar antes de que el pedido se cancele |
| `SPRING_PROFILES_ACTIVE` | (ninguno) | **Nunca** usar `dev` en producción: cargaría los datos de demo |

### Variables de entorno del frontend
| Variable | Uso |
|---|---|
| `API_URL` | URL de la API vista desde el servidor de Next (si no está, usa `NEXT_PUBLIC_API_URL`) |
| `NEXT_PUBLIC_API_URL` | URL pública de la API (ver `frontend/.env.example`). Por defecto `http://localhost:8080` |

> `API_URL` también define a dónde reenvía Next las llamadas a `/api/...`. Ese valor se fija al hacer el build: si cambia, hay que volver a construir el frontend.

### Cuentas y sesión

**Cómo funciona**
1. El usuario se registra o ingresa. La API revisa la contraseña (guardada con BCrypt, nunca en texto).
2. La API responde con la cookie `ebano_sesion`, que dura 7 días. Contiene un JWT firmado con el id del usuario.
3. El navegador envía la cookie en cada petición. La API busca al usuario y revisa su rol y que esté activo.

**Decisiones**

| Decisión | Por qué |
|---|---|
| Cookie `httpOnly` y no `localStorage` | Ningún script de la página puede leer la sesión |
| El navegador llama a `/api/...` en el mismo dominio y Next lo reenvía a Spring Boot (`rewrites`) | La cookie es propia del sitio; Safari bloquea las de otros dominios |
| `SameSite=Lax` + CORS | Otro sitio no puede hacer acciones en nombre del usuario |
| El rol se consulta en la base en cada petición | Desactivar una cuenta o cambiar su rol se aplica de inmediato |
| Toda ruta nueva de la API exige sesión, salvo las marcadas como públicas en `SecurityConfig` | Si se olvida configurar una, queda cerrada y no abierta |
| El registro siempre crea un `CLIENTE` | Nadie puede registrarse como administrador |

**Roles**
- **CLIENTE:** su perfil y sus direcciones (y sus pedidos, desde el paso 5).
- **ADMIN:** además, `/admin`. Desde allí subirá fotos de productos y manejará los banners, categorías, ofertas y pedidos (paso 6).

**Administrador de prueba (solo en local):** el correo y la contraseña están en `backend/src/main/resources/application-dev.yml`. En producción se definen con `ADMIN_EMAIL` y `ADMIN_PASSWORD`.

**Proteger una página nueva:** dentro de `<Suspense>`, llamar `await exigirUsuario("/ruta")` (de `lib/sesion.ts`). Si no hay sesión, lleva a `/ingresar` y después regresa a esa página.

### Carrito
- Se guarda en `localStorage` (clave `ebano_carrito`) y **solo contiene id y cantidad**. El nombre, el precio y el stock se piden a la API cada vez que se abre `/carrito`, sin caché.
- Máximo 48 productos distintos, igual al tamaño máximo de página de la API.
- No deja agregar más unidades que el stock. Si el stock baja después, el carrito avisa y pide reducir la cantidad. Los agotados no suman al subtotal y los retirados del catálogo se pueden quitar.
- Los cambios se ven en las demás pestañas abiertas.
- El subtotal es informativo: al crear el pedido, el servidor vuelve a calcular todo.

**Con sesión**
- El carrito real está en la cuenta (`carrito_items`) y el navegador guarda una copia marcada con el id del usuario (`dueno`). Cada cambio se ve de inmediato y luego se envía a la API, en orden.
- **Al ingresar** se unen los dos carritos. Si un producto está en ambos, queda la **cantidad mayor** (no se suman).
- **Al cerrar sesión** el carrito se borra del navegador, pero sigue en la cuenta. Importa en computadores compartidos.
- **Si la sesión vence** con la página abierta, sigue como carrito de visitante y se une al volver a ingresar.
- **Si un cambio no se guarda**, se avisa y se muestra lo que hay en la cuenta.
- Los cambios de otro dispositivo se ven al cargar una página o abrir `/carrito`.

### Pedidos
1. `/checkout` exige sesión. El cliente elige o agrega una dirección, escribe quién recibe y confirma.
2. La API toma los productos **del carrito de la cuenta** y los precios **del catálogo**. El navegador solo envía el total que vio: si no coincide, no se crea el pedido y se pide revisar.
3. En una sola transacción se crea el pedido, se descuenta el stock y se vacía el carrito.
4. El pedido queda `PENDIENTE_PAGO` durante 1 hora. Si el cliente lo cancela o se vence, pasa a `CANCELADO` y el stock vuelve.

| Decisión | Por qué |
|---|---|
| Comprar exige cuenta | La tabla `pedidos` necesita un usuario |
| El envío cuesta $0 | El sitio anuncia "Envío e instalación incluidos". Se cambia en `COSTO_ENVIO` (`PedidoService`) y en el resumen del checkout |
| Máximo 3 pedidos sin pagar por cuenta | Nadie puede reservar todo el inventario sin pagar |
| Las filas se bloquean siempre en el mismo orden: usuario y luego productos por id | Dos clientes no compran la misma última unidad, y dos compras no se bloquean entre sí |

> El consecutivo del código puede tener saltos (por ejemplo, si una compra falla a mitad de camino o al correr las pruebas). Es normal.

### Rastreo
- `/rastreo` pide el código y el correo de la compra, sin iniciar sesión. Muestra productos y las líneas de tiempo del pedido y de la instalación. **No muestra** dirección, teléfono ni valores.
- Si falla el código o el correo, el mensaje es el mismo: no se revela cuál existe.
- Es `POST` para que el correo no quede en la URL.
- Las notas del historial **las ve el cliente**: no escribir en ellas comentarios internos.
- `Seguimiento` es el mismo componente en `/rastreo` y en `/cuenta/pedidos/[codigo]`.

### Panel de pedidos
- **Pedido:** `PAGADO → EN_PREPARACION → DESPACHADO → ENTREGADO`. Se puede cancelar hasta `EN_PREPARACION`, con motivo obligatorio; el stock vuelve, pero **la devolución del dinero se hace aparte en Wompi**.
- **Nadie marca un pedido como pagado a mano.** Solo lo hace un pago confirmado por Wompi (`PedidoService.recibirPago`). Para probar sin Wompi, el panel muestra "Simular pago", que solo existe en el perfil `dev`.
- **Instalación:** se abre sola al pagarse un pedido con productos que la requieren. `PENDIENTE → AGENDADA → EN_CAMINO → INSTALADA`. Si la visita falla, "Cambiar agenda" la devuelve a `AGENDADA`.
- El cliente ve los estados, la fecha, la franja y las notas del estado. **No ve** el técnico ni las notas internas.
- La API dice qué cambios son posibles (`siguientes`) y el panel solo muestra esos botones. Las reglas están en `PedidosAdminService`.

### Pago con Wompi
1. "Pagar" registra un intento en `pagos` con su propia referencia y lleva al checkout de Wompi. El monto y la firma se calculan en el servidor.
2. Wompi regresa a `/checkout/resultado/[codigo]?id=...`. Esa página **no decide nada**: pregunta a la API cada 4 segundos.
3. El resultado se conoce por dos caminos, y repetirlos no cambia nada:
   - **Webhook** (`/api/pagos/wompi/eventos`) con la firma verificada. Es el principal.
   - **Consulta a Wompi** de servidor a servidor al regresar, si está la llave privada. Permite probar en local sin webhook.

| Caso | Qué pasa |
|---|---|
| Pago rechazado | El pedido sigue reservado y se puede intentar de nuevo |
| Pago en proceso al vencer el pedido | Se esperan 30 minutos más. Mientras tanto no se puede pagar otra vez ni cancelar |
| Se aprueba después de vencer | Se reactiva si hay stock; si no, queda **por devolver** |
| Se aprueba un pedido que canceló una persona | No se reactiva: queda por devolver |
| Pago repetido o por otro valor | Queda por devolver |
| El administrador cancela un pedido pagado | Queda por devolver |

- **El sistema no devuelve dinero.** `/admin/pedidos` avisa cuántas devoluciones hay; se hacen en Wompi y luego se marcan como hechas.
- El ambiente lo define la llave pública: `pub_test_` usa sandbox y `pub_prod_`, producción. Las cuatro llaves deben ser del mismo ambiente.
- **Por confirmar con un evento real:** el hash de ejemplo del [webhook en la documentación](https://docs.wompi.co/docs/colombia/eventos/) no corresponde a su propia cadena. Se programó según los pasos descritos allí.

### Llaves locales
Copiar `backend/secretos.properties.example` como `backend/secretos.properties` y poner ahí las llaves de pruebas. Está en `.gitignore` y solo lo lee el perfil `dev`.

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
| `/checkout/resultado/[codigo]` | Resultado del pago | Aprobado, rechazado o pendiente |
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
| `usuarios` | Clientes y administradores | `rol` CLIENTE/ADMIN; `proveedor_auth` LOCAL/GOOGLE; `password_hash` es NULL si solo usa Google; `documento` lo pide PSE; `acepta_datos_en` guarda cuándo autorizó el uso de sus datos (Habeas Data) |
| `direcciones` | Direcciones guardadas del cliente | `principal` marca la predeterminada |
| `categorias` | Categorías del menú | `slug` para la URL; `padre_id` permite subcategorías |
| `productos` | Catálogo | Precio en COP, stock, medidas en cm, `requiere_instalacion`, `destacado` |
| `producto_imagenes` | Galería del producto | `orden` define la imagen principal |
| `ofertas` | Ofertas del mes | Precio especial con `fecha_inicio` y `fecha_fin` |
| `banners` | Carrusel del inicio | Imagen de escritorio y de móvil, administrable |
| `carrito_items` | Carrito del usuario con sesión | El invitado lo guarda en el navegador y se une al iniciar sesión |
| `pedidos` | Orden de compra | `vence_en` es el límite para pagar; `codigo` público para rastreo (ej. `EI-2027-000123`); copia de la dirección de envío |
| `pedido_items` | Líneas del pedido | Copia el nombre, SKU y precio para que el histórico no cambie |
| `pedido_historial` | Línea de tiempo del rastreo | Un registro por cada cambio de estado |
| `pagos` | Transacciones con Wompi | `referencia` propia, `transaccion_id` de Wompi, `respuesta` JSONB para auditoría; `devolucion` y `novedad` |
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
- Un pedido pasa a `PAGADO` **solo** cuando Wompi confirma el pago al servidor (webhook firmado o consulta directa), nunca por lo que diga el frontend.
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

### Responsive
Es un requisito de **cada** pantalla, incluido el panel de administración. Se diseña primero para celular y se amplía con `md:` y `lg:`.

| Ancho | Representa | Referencia |
|---|---|---|
| 320 px | Celular pequeño | Una columna; nada se corta ni se sale |
| 375 px | Celular común | Una columna, productos en 2 columnas, menú lateral |
| 768 px (`md`) | Tablet | Más espacio y texto base de 17 px |
| 1024 px (`lg`) | Escritorio | Varias columnas, productos en 4 columnas, menú centrado |

**Revisar antes de subir un cambio de interfaz**
- [ ] Sin scroll horizontal de la página en ninguno de los cuatro anchos.
- [ ] Botones y controles táctiles de unos 44 px de alto.
- [ ] Nada importante depende de pasar el mouse por encima (en celular no existe).
- [ ] Campos de formulario con texto de 16 px o más, para que iPhone no haga zoom al escribir.
- [ ] El botón flotante de WhatsApp no deja inaccesible ninguna acción.
- [ ] Las tablas (panel de administración) se vuelven tarjetas o tienen su propio scroll.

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
- **Ícono de cuenta**: con sesión iniciada muestra un punto en el color de acento.
- **Carrito**: lista de productos con selector de cantidad y resumen fijo a un lado. El ícono del header muestra el total de unidades, y no muestra número si está vacío.
- **Campo** y **Aviso** (`components/ui`): entrada de formulario con su error debajo, y mensaje general junto al botón de enviar.

---

## 8. Hoja de ruta

| Paso | Contenido | Estado |
|---|---|---|
| 1 | Mapa de pantallas y modelo de datos | ✅ Hecho |
| 2 | Esqueleto: Spring Boot con `/api/health`, Next.js con navbar y footer, Postgres en Docker, CI | ✅ Hecho |
| 3 | Catálogo: categorías, listado, detalle, buscador, ofertas (API + pantallas) | ✅ Hecho |
| 4 | Autenticación: correo y Google, roles, Spring Security + JWT | 🟡 Correo y roles hechos; falta Google |
| 5 | Carrito y checkout con Wompi (PSE) en sandbox | 🟡 Programado; falta probar con las llaves de Wompi |
| 6 | Rastreo de pedido e instalación, correos, recuperar contraseña, panel de administración (subida de imágenes, banners, productos, pedidos) | 🟡 Hechos el rastreo y el panel de pedidos e instalaciones |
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

### 2026-12-29
- **Paso 4, cuentas con correo y contraseña:**
  - Backend: registro, inicio y cierre de sesión, perfil, direcciones y permisos por rol. Migración `V3__autorizacion_datos.sql`. 16 pruebas nuevas; 28 en total, todas pasan.
  - Frontend: `/ingresar`, `/registro`, `/cuenta` y `/admin` (por ahora solo muestra las secciones que vendrán). El header indica si hay sesión.
  - `CorsConfig` se eliminó: CORS ahora está en `SecurityConfig`.
- **Datos de contacto reales** en `frontend/src/lib/site.ts`: WhatsApp, teléfono y correo.

### 2026-12-31
- **Paso 5, parte 1, carrito del visitante:**
  - Frontend: "Agregar al carrito" con cantidad en la ficha de producto, contador real en el header y página `/carrito`.
  - Backend: `/api/productos` acepta `ids` y devuelve el `stock` en el listado. 2 pruebas nuevas; 30 en total, todas pasan.

- **Paso 5, parte 2, carrito con sesión:**
  - Backend: `/api/carrito` (ver, unir, cambiar y quitar). 7 pruebas nuevas; 37 en total, todas pasan.
  - Frontend: el carrito se une al ingresar y se sincroniza con la cuenta.
- **Paso 5, parte 3, checkout y pedidos:**
  - Backend: `/api/pedidos`, reserva de stock, vencimiento automático y migración `V4__pedidos_vencimiento.sql`. 10 pruebas nuevas; 47 en total, todas pasan. Una simula a cinco clientes comprando la última unidad a la vez.
  - Frontend: `/checkout`, `/cuenta/pedidos` y `/cuenta/pedidos/[codigo]`, con cancelación.
- **Paso 6, rastreo:** `/api/rastreo` y página `/rastreo`, con línea de tiempo del pedido y de la instalación. 2 pruebas nuevas; 49 en total, todas pasan.
- **Paso 6, panel de pedidos:** `/admin/pedidos` (búsqueda, filtros y detalle), cambio de estado, cancelación, agenda de instalaciones en `/admin/instalaciones` y pago simulado para desarrollo. 5 pruebas nuevas; 54 en total, todas pasan.
- **Paso 5, parte 4, pago con Wompi:** checkout firmado, webhook, verificación, página de resultado, pagos tardíos y devoluciones en el panel. Migración `V5__pagos_devolucion.sql`. 13 pruebas nuevas; 67 en total, todas pasan. **Falta probarlo contra Wompi**: se probó con llaves inventadas y eventos simulados.
- **Responsive** queda como requisito de cada pantalla (sección 7). Corregido: la barra de orden de los listados se salía a 320 px.

### Pendientes conocidos
- **Ingreso con Google**: falta crear el Client ID de OAuth en Google Cloud Console.
- **Recuperar contraseña** (`/recuperar`): necesita el envío de correos (paso 6). El registro tampoco verifica todavía que el correo sea del usuario.
- **Límite de intentos** en el ingreso y en el rastreo: agregarlo antes de publicar el sitio, para frenar a quien pruebe contraseñas o códigos de pedido.
- **Política de datos** (`/privacidad`): el registro enlaza a ella, pero la página se crea en el paso 7. Debe existir antes de recibir clientes reales.
- **Filtros por precio, material y color** en las categorías.
- **Definir el color de marca** (hoy es roble `#9c6b3e`, provisional).
- **Fotografías reales**: el hero, las categorías y los productos usan rellenos dorados provisionales.
- Reemplazar en `frontend/src/lib/site.ts` los enlaces de redes sociales (marcados con TODO).
- **Pago con Wompi:** sin llaves, el botón "Pagar" avisa que el pago aún no está disponible. Al publicar, registrar en Wompi la URL de eventos (`https://DOMINIO/api/pagos/wompi/eventos`) y definir `SITIO_URL` y las variables `WOMPI_*`.
- Las fotos de producto se cargarán desde el panel de administración (paso 6) con Cloudinary. `next.config.ts` ya permite `res.cloudinary.com`.
- El formulario de newsletter todavía no envía datos (paso 7).

---

## 10. Para retomar

_Actualizado: 2026-12-31._

**Dónde vamos:** pasos 1 a 3 terminados. Del paso 4 solo falta Google. El paso 5 está programado completo; falta probar el pago con las llaves de pruebas de Wompi. Del paso 6 ya están el rastreo y el panel de pedidos; siguen productos y fotos. Todo está subido en `dev`.

### Encender el proyecto (Windows)
1. Abrir Docker Desktop y, en la raíz del repositorio: `docker compose up -d`
2. Backend: `cd backend` y luego `.\mvnw.cmd spring-boot:run`
3. Frontend, en otra terminal: `cd frontend` y luego `npm run dev`
4. Abrir http://localhost:3000. Los datos del administrador de prueba están en `application-dev.yml`.

### Lo siguiente: paso 5, carrito y pago

En este orden, y cada parte se puede probar sola:

| # | Parte | Qué se hace |
|---|---|---|
| 1 ✅ | Carrito del visitante | Activar "Agregar al carrito" en la ficha de producto, contador real en el header y página `/carrito` (cantidades, subtotal, eliminar). Se guarda en el navegador |
| 2 ✅ | Carrito con sesión | API `/api/carrito` con la tabla `carrito_items`. Al ingresar, se une el carrito del navegador con el de la cuenta |
| 3 ✅ | Checkout | `/checkout`: dirección, teléfono, resumen y creación del pedido (`pedidos`, `pedido_items`) |
| 4 🟡 | Pago | Wompi con PSE, webhook con firma verificada y página de resultado. Falta probarlo con las llaves de sandbox |

Las tablas ya existen desde la migración V1.

**Reglas que no se pueden olvidar**
- Cada pantalla se prueba en celular, tablet y escritorio (ver [Responsive](#responsive)).
- El servidor calcula precios, ofertas y total. Nunca se confía en los valores que envía el navegador.
- Se revisa el stock al crear el pedido, y se descuenta sin vender dos veces la última unidad.
- El pedido pasa a `PAGADO` solo cuando Wompi lo confirma al servidor.
- Wompi no puede llamar a `localhost`: para probar el webhook en local hace falta un túnel (URL pública temporal). Con la llave privada se puede probar el resto sin él.

### Decisiones tomadas (2026-12-31)
- Para comprar hay que tener cuenta.
- El envío cuesta $0.
- El stock se descuenta al crear el pedido y se devuelve si no se paga en 1 hora.
- Si un pago se aprueba tarde, el pedido se reactiva si hay stock; si no, se marca para devolución.

### Lo que debe conseguir David
- [ ] Cuenta de comercio en Wompi, con sus llaves de **pruebas**: llave pública, llave privada, secreto de integridad y secreto de eventos (para probar el pago). No hacen falta el RUT ni la cuenta bancaria hasta cobrar de verdad. Van en `backend/secretos.properties`
- [ ] Client ID de OAuth en Google Cloud Console (para terminar el paso 4)
- [ ] Color de marca, fotos reales y enlaces de redes sociales

Las llaves y secretos van en variables de entorno. Nunca en el repositorio ni en el chat.
