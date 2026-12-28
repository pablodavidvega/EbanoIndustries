# Ébano Industries

Tienda en línea de muebles: catálogo, ofertas del mes, pago con PSE, rastreo de pedido e instalación.

- `frontend/`: Next.js 16 + React 19 + Tailwind CSS 4
- `backend/`: Java 21 + Spring Boot 4 + PostgreSQL 17 + Flyway

## Arranque rápido

```bash
docker compose up -d                 # PostgreSQL en localhost:5433
cd backend && ./mvnw spring-boot:run # API en http://localhost:8080
cd frontend && npm install && npm run dev   # Web en http://localhost:3000
```

La documentación completa del proyecto está en [EI.md](EI.md).
