# ProdSmart Portal

Portal web SPA en **HTML/CSS/JS vanilla** para monitoreo IoT industrial con roles (Operario, Cliente, Administrador), dashboards en tiempo real, alertas, bitácora, configuración y auditoría.

## Estructura

```text
/prodsmart-portal/
  index.html
  /pages/
    login.html
    operario.html
    cliente.html
    admin.html
    notfound.html
  /assets/
    /css/
      base.css
      theme.css
      components.css
    /js/
      app.js
      auth.js
      api.js
      store.js
      ui.js
      charts.js
      simulator.js
      permissions.js
    /img/
  README.md
```

## Cómo correr local

1. Abrir la carpeta en VSCode.
2. Ejecutar con extensión **Live Server** sobre `index.html` (recomendado para evitar restricciones CORS al cargar páginas por `fetch`).
3. Alternativa: servidor simple (`python -m http.server`) y abrir `http://localhost:8000/prodsmart-portal/`.

> Puede funcionar con archivo local en algunos navegadores, pero SPA + `fetch` normalmente requiere servidor local.

## Credenciales demo

- `operario01 / prodsmart`
- `cliente01 / prodsmart`
- `admin01 / prodsmart`

## Funciones incluidas

- Login simulado + token y rol en `localStorage`.
- Router SPA hash (`#/login`, `#/operario`, `#/cliente`, `#/admin`, `#/notfound`) con lazy-load de vistas.
- RBAC frontend con guards por rol.
- Dashboard Operario: KPIs tiempo real, charts, alertas, filtros y bitácora con modal.
- Dashboard Cliente: KPIs agregados, consumo por hora, tendencia costo y exportación CSV/JSON.
- Dashboard Admin: salud de nodos, edición de umbrales y auditoría.
- Simulador de telemetría/health cada 2 segundos.

## Integración futura API real

En `assets/js/api.js` existe la bandera:

```js
const USE_REAL_API = false;
```

Cambiar a `true` para usar `fetch` con endpoints:

- `/api/operacion/realtime`
- `/api/cliente/resumen`
- `/api/admin/health`
- `/api/admin/config`

La interfaz es:
- `getRealtimeTelemetry(scope)`
- `getKpis(scope)`
- `getHealth(scope)`
- `updateThresholds(payload)`
