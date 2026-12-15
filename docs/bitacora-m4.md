# Bitácora M4 · Calidad de código y seguridad

Fecha de actualización: 2026-12-15  
Rama de trabajo: `feat/calidad-m4`

## Paso 1 · Regla de negocio y `POST /pedidos`

- Commit `342c151` (`feat: agregar endpoint POST /pedidos y tests de casos borde`).
- Implementa validación del body, cálculos de precio y descuento en servidor, bloqueo ordenado de productos y descuento transaccional de stock. Si falta stock, revierte la transacción.
- Verificación informada en la sesión: `api` 50/50 tests (incluye los 4 tests de integración con PostgreSQL), `web` 7/7 tests; lint TypeScript de ambas carpetas aprobado.
- La integración requiere una base dedicada indicada por `DATABASE_URL_TEST`. La base local `feria_andina_test` fue creada para correr la suite.
- Cobertura (`npm test -- --coverage`, V8): 95.48% statements, 92.18% branches, 97.14% functions y 95.39% lines.
- Archivos con líneas sin cubrir: `src/config/db.ts` (10-11), `src/middlewares/errorHandler.ts` (18), `src/services/pedidos.ts` (115), `src/validations/pedidos.ts` (23, 37) y `src/validations/productos.ts` (12). Suite completa: 50/50 tests y 4/4 archivos aprobados.

## Paso 2 · Refactor

- Commit `b5af4d8` (`refactor: separar validacion y descuento de stock en pedidos`).
- Se extrajeron `obtenerProductosPedido` y `descontarStockYCalcularItems` de `crearPedido` para separar validaciones y bloqueos de productos del descuento de stock y el cálculo de subtotales. Se conservaron consultas, orden transaccional y errores del contrato.
- Antes del cambio: `api/src/services/pedidos.test.ts`, 8/8 tests.
- Después del cambio: suite completa de API, 50/50 tests incluyendo integración; `npm run lint` aprobado.

## Paso 3 · Revisión de código

- Revisión local de `api/src/services/pedidos.ts`: consultas parametrizadas; productos bloqueados en orden ascendente para reducir interbloqueos; cambios de stock, pedido y detalle dentro de una transacción.
- PR #1 (`DrakoZE/Feria-Andina-Proyecto#1`): la página y sus checks no fueron accesibles desde este entorno; se revisó el diff de la rama remota localmente. Se detectó que descuentos con más de 4 decimales se calculaban con la precisión original, mientras PostgreSQL los almacenaba como `NUMERIC(5, 4)`. La validación ahora limita la precisión a 4 decimales, alineada con la columna; se documentó la regla y se agregaron casos de prueba. Los dos casos nuevos fallaron antes del fix y pasaron después.

## Paso 4 · Seguridad

### Dependencias

- `npm audit` en `api/`: 0 vulnerabilidades reportadas (210 dependencias analizadas).
- `npm audit` en `web/`: 0 vulnerabilidades reportadas (160 dependencias analizadas).

### Búsqueda de secretos

- Búsqueda estática de patrones comunes de claves privadas y tokens en archivos del proyecto, excluyendo `.env`, dependencias instaladas y `.git`: sin coincidencias.
- No se leyeron archivos `.env`. La búsqueda por patrones no garantiza detectar todos los secretos posibles.

### Revisión OWASP Top 10:2025

Revisión estática de las rutas actuales (`GET /productos` y `POST /pedidos`) y sus validaciones, servicios y middleware.

| Categoría | Observación |
|---|---|
| A01 Broken Access Control | Las rutas no tienen autenticación ni autorización. El MVP documenta que no incluye autenticación; limitar el acceso antes de usar datos reales o exponer la API públicamente. |
| A02 Security Misconfiguration | No se observan middleware explícitos de encabezados de seguridad ni límites de tasa. `express.json()` conserva su límite predeterminado. Revisar HTTPS, CORS y configuración del proxy al desplegar. |
| A03 Software Supply Chain Failures | Hay lockfiles y `npm audit` no reporta vulnerabilidades conocidas. El chequeo no evalúa procedencia, scripts ni integridad del proceso de publicación. |
| A04 Cryptographic Failures | No se encontró material de clave en la búsqueda estática. El cifrado de tráfico y el almacenamiento de credenciales dependen de la configuración del despliegue/PostgreSQL; no se verificaron aquí. |
| A05 Injection | Las consultas de productos y pedidos usan parámetros SQL; no se observó concatenación de valores de usuario en SQL. |
| A06 Insecure Design | La transacción y el bloqueo de stock previenen sobreventa. Falta protección contra abuso por volumen (rate limiting); el descuento de hasta 100% está permitido por contrato. |
| A07 Authentication Failures | No hay autenticación, de acuerdo con el alcance documentado del MVP. No usar endpoints de escritura en producción pública sin definir identidad y autorización. |
| A08 Software or Data Integrity Failures | Los importes se calculan en servidor y el cliente no aporta precios ni totales. No se revisaron controles de integridad del pipeline de despliegue. |
| A09 Security Logging and Alerting Failures | No hay logging estructurado ni alertas para fallos de negocio o errores internos. El manejador evita filtrar detalles del error al cliente. |
| A10 Mishandling of Exceptional Conditions | Errores HTTP controlados tienen respuesta JSON genérica para errores internos. Conviene registrar fallos internos y proteger el rollback ante un fallo secundario para conservar el error original. |

Fuente de categorías: [OWASP Top 10:2025](https://top10.owasp.org/).

## Paso 5 · Documentación

- Esta bitácora registra hashes, cambios, resultados de pruebas y hallazgos para continuar el seguimiento del módulo.
