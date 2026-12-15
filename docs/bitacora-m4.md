# Bitácora M4 · Calidad antes del deploy

Fecha: 2026-12-15

Rama: `feat/calidad-m4`

## Tests

- **Regla elegida:** creación de pedidos con descuentos y stock. El servidor es la fuente de verdad para precios, descuentos aplicados, subtotales y stock disponible.
- **Casos borde propuestos por IA y validados contra `docs/api-pedidos.md` y las pruebas:**
  - ✅ Descuento 0 y 1; ambos límites están permitidos.
  - ✅ Descuento con 4 decimales (`0.1234`) aceptado; 5 decimales (`0.12345`, `0.00001`) rechazados porque PostgreSQL persiste `NUMERIC(5, 4)`.
  - ✅ Cantidad exactamente igual al stock; compra válida.
  - ✅ Cantidad superior al stock y stock igual a 0; `409` y rollback de los otros ítems.
  - ✅ Dos pedidos concurrentes por las últimas unidades; uno obtiene `201` y el otro `409`.
  - ✅ Producto inactivo o inexistente (`404`), producto de otra cooperativa (`400`) y producto duplicado (`400`).
  - ✅ Descuento negativo, superior a 1, no numérico, no finito y con exceso de precisión (`400`).
  - ❌ Transiciones/cancelación de pedidos: no aplican a `POST /pedidos`, que solo crea pedidos.
- **Integración:** `POST /pedidos` con PostgreSQL de prueba y Supertest: caso válido `201`, body inválido `400`, falta de stock `409` con rollback y concurrencia. La ejecución completa anterior al último cambio pasó 50/50. Las pruebas nuevas posteriores cubren limitador y JSON inválido; el conjunto unitario actual pasa 51/51. Hay que repetir `npm test` con `DATABASE_URL_TEST` después de estos cambios para confirmar la integración actual.
- **Cobertura anterior a las pruebas nuevas:** 95.48% statements, 92.18% branches, 97.14% functions y 95.39% lines. No estaba probado el manejo de JSON malformado ni el límite de solicitudes. Recalcular con `npm test -- --coverage` luego del último cambio; las líneas sin cubrir del reporte previo fueron `src/config/db.ts` (10-11), `src/middlewares/errorHandler.ts` (18), `src/services/pedidos.ts` (115), `src/validations/pedidos.ts` (23, 37) y `src/validations/productos.ts` (12).

## Refactors

| Smell diagnosticado | Archivo | Commit | Cambio |
|---|---|---|---|
| `crearPedido` concentraba validación de cooperativa/productos, bloqueo, stock y cálculo | `api/src/services/pedidos.ts` | `b5af4d8` | Extraer `obtenerProductosPedido` y `descontarStockYCalcularItems`. |
| El mapeo de filas SQL al DTO público estaba mezclado con las inserciones transaccionales | `api/src/services/pedidos.ts` | `13ee8c7` | Extraer `mapearItemPedidoCreado` y `mapearPedidoCreado`. |
| `validarItem` mezcla verificación de forma, unicidad y reglas de cantidad/descuento | `api/src/validations/pedidos.ts` | Diagnóstico, sin cambio | Se mantuvo para no fragmentar cuatro comprobaciones breves sin una mejora clara. |

Los dos refactors se guardaron en commits separados y sus pruebas de servicio (8/8) y lint pasaron después de cada cambio.

## Code review (PR: [#2](https://github.com/DrakoZE/Feria-Andina-Proyecto/pull/2))

| Comentario de la IA | Veredicto | Motivo |
|---|---|---|
| El descuento podía tener más precisión que `NUMERIC(5, 4)`, dejando descuento persistido y subtotal inconsistentes. | 🟢 Correcto | Se reprodujo con 5 decimales; validación ahora acepta como máximo 4. Fix `50d806b`; pruebas nuevas fallaron antes y pasan después. |
| La creación de pedidos no exige autenticación. | 🟡 Discutible | Se decidió que el checkout de clientes sea público y no contiene credenciales en el frontend. Se limita el abuso por IP; futuros endpoints de lectura/gestión de pedidos necesitarán autorización. |

- **Mi observación:** un body JSON malformado llegaba al handler genérico y recibía `500`. La prueba Supertest fallaba antes (`500` frente al `400` esperado); el middleware ahora responde `400` con error genérico. Corregido en `cc9a4c9`.
- Revisión del módulo middleware en el PR propio: el limitador usa memoria del proceso. Para varias réplicas se requiere un store compartido o rate limit en el gateway; el proxy de producción debe configurarse para que `req.ip` represente la IP cliente correcta.

## Seguridad

- **`npm audit`:** `api` 0 vulnerabilidades (210 dependencias); `web` 0 vulnerabilidades (160 dependencias). No se agregaron dependencias para los cambios.
- **Secretos:** búsqueda de patrones comunes de claves privadas y tokens en archivos actuales y commits del historial: sin coincidencias. `.env` no se leyó y no hay archivos `.env` versionados. La búsqueda por patrones no detecta todos los secretos posibles.
- **Control de acceso / diseño:** `/productos` es lectura pública y el POST es checkout de invitado por decisión de producto. El limitador `10 pedidos/minuto/IP` mitiga abuso básico. El estado y los datos de pedido no se exponen por GET/PATCH en esta API. Si se agregan endpoints de gestión, deben exigir identidad y autorización.
- **Vulnerabilidad corregida — OWASP A06:2025 Insecure Design (abuso de recursos):** `POST /pedidos` no tenía límite por IP. Se agregó límite de 10 solicitudes por minuto y respuesta `429` con `Retry-After`, sin dependencias. La prueba esperaba `429` en la solicitud 11; antes del fix recibía `400`, después recibe `429`. Commit `cc9a4c9`.
- **Manejo de excepciones — OWASP A10:2025:** JSON malformado devolvía `500`; ahora devuelve `400` sin filtrar detalles. Test red/green documentado arriba; commit `cc9a4c9`.
- **Límite operativo:** el rate limit está en memoria y aplica por proceso. No equivale a una protección distribuida contra bots; configurar un gateway/store compartido antes de escalar a varias instancias.

## Entrega

- Repositorio: [DrakoZE/Feria-Andina-Proyecto](https://github.com/DrakoZE/Feria-Andina-Proyecto)
- PR revisado: [#2](https://github.com/DrakoZE/Feria-Andina-Proyecto/pull/2)
- Bitácora: `docs/bitacora-m4.md`
- Commits M4: `342c151` (endpoint y tests), `b5af4d8` (refactor 1), `50d806b` (precisión de descuentos), `cc9a4c9` (antiabuso y JSON), `13ee8c7` (refactor 2), `5c638c7` (bitácora/contrato) y `6ec7efe` (reflexión y regla sugerida).

## Reflexión (borrador para adaptar)

- **Caso borde que la IA ayudó a detectar:** aceptar descuentos con más precisión que la columna SQL podía guardar; también se cubrió la concurrencia por las últimas unidades.
- **Sugerencia descartada:** probar transiciones y cancelación de estados dentro de `POST /pedidos`; esos casos pertenecen a otros endpoints.
- **Comentario más difícil de evaluar:** exigir autenticación para crear pedidos. Se decidió mantener checkout de invitado público y reducir abuso con límite por IP, sin exponer una clave en el frontend.
- **Regla propuesta para `AGENTS.md`:** “Los endpoints públicos de escritura deben tener validación de tamaño y formato, protección contra abuso probada y límites documentados; nunca incluir secretos de servidor en el frontend. Toda ruta que lea o modifique pedidos existentes debe exigir autorización.”
