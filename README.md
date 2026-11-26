# UCB Prácticas — Frontend

Aplicación Angular 21 de la **Plataforma de Prácticas Preprofesionales** de la
Universidad Católica Boliviana «San Pablo», Sede Santa Cruz.

Este repositorio contiene **solo el frontend**. El backend ASP.NET Core y el
contrato de la API viven en el repositorio `ucb-practicas-backend`
(`docs/api-contrato.md`).

## Stack

- Angular 21 (standalone, signals, zoneless)
- Angular Material 3
- TypeScript estricto
- Vitest para pruebas unitarias

## Estructura

```text
src/app/
├── core/
│   ├── api/            # Servicios HTTP (contratos de la API)
│   └── layout/         # Barra superior, contenido y pie
├── features/           # Páginas por funcionalidad (lazy)
│   └── home/
├── app.config.ts       # Providers globales (router, HTTP)
├── app.routes.ts
└── app.ts
```

## Requisitos

- Node.js 20.19+ y npm
- Backend en ejecución en `http://localhost:5080`

## Puesta en marcha

```bash
npm install
npm start
```

La aplicación queda en `http://localhost:4200`. El servidor de desarrollo usa
`proxy.conf.json` para redirigir `/api` y `/health` a la API, evitando CORS.

## Comandos

```bash
npm start        # desarrollo con proxy
npm run build    # compilación de producción
npm test         # pruebas unitarias
```

## Estado del avance

**Etapa 0:** layout con Angular Material y página de inicio que verifica en
tiempo real la API y PostgreSQL mediante `/health`.

**Siguiente:** autenticación, guards por rol y pantallas de administración
(etapa 2).
