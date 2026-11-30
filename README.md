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
│   ├── auth/           # Sesión, guards, interceptor y etiquetas de rol
│   └── layout/         # Barra superior, contenido y pie
├── features/           # Páginas por funcionalidad (lazy)
│   ├── login/
│   └── home/
├── app.config.ts       # Providers globales (router, HTTP, inicialización)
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

## Autenticación

- El **access token** se guarda solo en memoria; no se escribe en `localStorage`.
- El **refresh token** vive en una cookie `HttpOnly` que el navegador envía al
  endpoint `/api/v1/auth/refresh`.
- Al recargar la página, un inicializador de Angular restaura la sesión si existe
  la cookie marcadora `ucb_session`.
- El interceptor añade el `Bearer`, y ante un `401` intenta refrescar una sola vez
  y reintenta la petición. Varias peticiones simultáneas comparten el mismo refresh.
- `authGuard` protege las rutas privadas; `guestGuard` evita volver al login con
  sesión activa; `roleGuard(...)` queda disponible para rutas por rol.

Los usuarios de demostración y el secreto JWT se configuran en el repositorio
del backend (ver su README).

## Estado del avance

**Avance del 25 % completado:** autenticación, administración, configuración
multicarrera, empresas/tutores y prácticas. La base se puede reiniciar y sembrar
desde cero, y las pruebas funcionales están documentadas.

**Siguiente:** segunda etapa (documentos, seguimiento, evaluaciones y analítica).
