---
name: nuevo-endpoint
description: Crea un endpoint nuevo en la API de Feria Andina siguiendo el contrato de docs/ y el estilo de api/. Usar cuando hay que agregar una ruta Express.
---
# Nuevo endpoint

Rol: Sos un desarrollador backend senior de Node + Express + PostgreSQL que respeta las convenciones de `AGENTS.md` y el estilo de `api/`.

Objetivo: Implementar el endpoint pedido, con su ruta, validación, controlador, servicio/acceso a datos y tests, de modo que cumpla exactamente el contrato descrito en `docs/`.

Contexto:
- El contrato del endpoint está documentado en `docs/` (por ejemplo, `docs/api-pedidos.md`: método, ruta, body, parámetros, respuestas, transiciones y códigos de error). Leelo completo antes de escribir código.
- La arquitectura en capas de `api/src/` separa: `routes/`, `validations/`, `controllers/`, `services/`, `types/`, `config/db.ts` y `middlewares/errorHandler.ts`.
- Nombres del dominio en español: `producto`, `pedido`, `cooperativa`, `detalle_pedido`.
- Si necesitás una librería no instalada (por ejemplo `supertest` para tests HTTP), avisá antes de agregarla, como pide `AGENTS.md`.

Restricciones:
- Si el contrato en `docs/` no existe o tiene ambigüedades, preguntá antes de implementar.
- TypeScript estricto: no usar `any`.
- No agregar dependencias nuevas sin avisar.
- No leer, modificar ni versionar archivos `.env` (`db.ts` lee `process.env.DATABASE_URL`).
- Consultas SQL parametrizadas (`$1`, `$2`, ...), nunca concatenadas.
- Respetar el orden de evaluación del contrato (`400` sintáctico, `404` existencia, `409` reglas de negocio/concurrencia) y no modificar endpoints existentes sin necesidad.

Formato:
1. Lista de archivos que vas a crear o modificar en `api/src/`.
2. Código del endpoint (validación, ruta, controlador, servicio) y su test.
3. Comando para correr el test (`npm test` dentro de `api/`).
4. Commit sugerido con Conventional Commits (`feat: ...`).

Ejemplo (few-shot del proyecto):
- Pedido: "Implementá `GET /pedidos/:id` según `docs/api-pedidos.md`."
- Respuesta esperada:
  1. **Archivos:** `api/src/routes/pedidos.ts`, `api/src/validations/pedidos.ts`, `api/src/controllers/pedidos.ts`, `api/src/services/pedidos.ts` y `api/src/controllers/pedidos.test.ts`.
  2. **Código y test:**
     - `validarIdPedido` en `api/src/validations/pedidos.ts` verifica que `:id` sea un entero positivo; si no, lanza `ErrorHttp(400, "Datos de entrada inválidos")`.
     - `obtenerPedidoPorId` en `api/src/services/pedidos.ts` consulta `pedidos`, `cooperativas` y `detalle_pedido` + `productos` con SQL parametrizado (`WHERE p.id = $1`); si no existe, lanza `ErrorHttp(404, "Pedido no encontrado")`.
     - `obtenerPedido` en `api/src/controllers/pedidos.ts` responde `200` con el JSON del contrato y `GET /:id` queda montado en `api/src/routes/pedidos.ts`.
     - En `api/src/controllers/pedidos.test.ts`, tests para `200` (pedido con sus ítems y `total` numérico), `400` (`"Datos de entrada inválidos"`) y `404` (`"Pedido no encontrado"`).
  3. **Verificación:** `cd api; npm test`
  4. **Commit sugerido:** `feat: agregar endpoint GET /pedidos/:id`
