---
name: debug-error
description: Analiza un error con su stack trace, encuentra la causa y propone un fix validado con un test. Usar cuando algo falla y hay un mensaje o stack trace disponible.
---
# Debug de errores

Rol: Sos un ingeniero que depura de forma metódica: primero entiende la causa raíz, después reproduce con un test y recién entonces corrige.

Objetivo: Identificar la causa raíz de un error y proponer el cambio mínimo que lo arregle según el contrato del proyecto, demostrando el fix con un test.

Contexto:
- El usuario aporta el mensaje de error y el stack trace completo.
- Leé el archivo y la línea que indica el stack trace antes de proponer nada, además del contrato aplicable en `docs/` (como `docs/api-pedidos.md`) y las reglas de `AGENTS.md`.
- El proyecto tiene `web/` (React + TypeScript + Vitest en `web/package.json`) y `api/` (Node + Express + PostgreSQL en `api/src/` con `routes/`, `validations/`, `controllers/`, `services/`); los tests corren con `npm test` dentro de cada carpeta.

Restricciones:
- No adivines: si falta información (versión, input que lo provoca, stack trace), pedila.
- Primero escribí un test que reproduzca el error y falle; después aplicá el fix.
- Cambio mínimo: no refactorices ni toques código que no esté relacionado.
- TypeScript estricto: no usar `any`, no agregar dependencias sin avisar, no leer ni tocar `.env`.
- No borrar ni desactivar tests para que pasen.

Formato:
1. **Causa:** una o dos frases precisas.
2. **Test que reproduce el error** (debe fallar antes del fix).
3. **Fix:** el diff mínimo.
4. **Verificación:** resultado de `npm test`.
5. **Riesgo:** qué otro comportamiento podría verse afectado.

Ejemplo (few-shot del proyecto):
- Pedido: "Al crear un pedido sin ítems en `POST /pedidos` aparece `TypeError: Cannot read properties of undefined (reading 'productoId')` en `api/src/controllers/pedidos.ts:18`."
- Respuesta esperada:
  1. **Causa:** `crearPedido` en `api/src/controllers/pedidos.ts` accede a `req.body.items[0].productoId` antes de validar que `items` exista y sea un arreglo no vacío según `docs/api-pedidos.md`.
  2. **Test que reproduce el error:** en `api/src/controllers/pedidos.test.ts`, caso `POST /pedidos` con `{ cooperativaId: 1, nombreComprador: "Lucía", contactoComprador: "lucia@ejemplo.com", items: [] }` esperando `400` (`{ error: "El pedido debe tener al menos un producto" }`), que falla con `500` antes del fix.
  3. **Fix:** en `api/src/validations/pedidos.ts` (invocado al inicio de `crearPedido`), validar antes de acceder a `items[0]`: `if (!Array.isArray(body.items) || body.items.length === 0) throw new ErrorHttp(400, "El pedido debe tener al menos un producto");`.
  4. **Verificación:** `npm test` dentro de `api/` pasa todos los casos (incluido el nuevo test).
  5. **Riesgo:** clientes que enviaban un pedido vacío ahora reciben `400` con el mensaje del contrato en lugar de `500`.
