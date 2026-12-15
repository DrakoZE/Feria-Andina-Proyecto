# Bitácora M2 · Diseño de la API de pedidos

## Herramienta usada
Antigravity

## Cadena de prompts

### Paso 1 · Modelo de datos
- Prompt: rol de arquitecto PostgreSQL; objetivo: modelo de cooperativas, productos y pedidos; restricciones: PK/FK explícitas, `precio_unitario` en el detalle, sin usuarios ni pagos.
- Qué revisé: una tabla por entidad, dinero en `NUMERIC` y no `FLOAT`, estados definidos y `precio_unitario` guardado en el detalle.
- Qué corregí y por qué: la IA no contemplaba `descuento`, pero mi función `calcularTotal` sí lo usa. Pedí agregarlo a `detalle_pedido` con `CHECK (descuento BETWEEN 0 AND 1)` y recalcular el `subtotal`. También aclaré que `pedido.total` lo calcula el servicio y no el cliente.

### Paso 2 · Contrato de endpoints
- Prompt: contrato de crear, consultar y cambiar estado, con el modelo aprobado como contexto.
- Qué revisé: que los campos coincidieran con el modelo y que las cuentas del ejemplo cerraran (2700 + 1600 = 4300).
- Qué corregí y por qué: separé cada error 400 en su propio bloque; definí que cantidad negativa, cero o decimal responden "Cantidad inválida"; agregué las transiciones permitidas; dejé escrito que el stock se descuenta al crear el pedido.

### Paso 3 · Estructura en Express
- Prompt: estructura de carpetas en `api/src/` con `routes/`, `validations/`, `controllers/`, `services/`, `types/`, `config/db.ts` y `middlewares/`, usando como contexto el modelo y contrato aprobados y `AGENTS.md`.
- Qué revisé: que cada capa tuviera una sola responsabilidad y que se indicara dónde va cada endpoint (`POST /pedidos`, `GET /pedidos/:id`, `PATCH /pedidos/:id/estado`).
- Qué corregí y por qué: agregué la reposición de stock al cancelar en `services/pedidos.ts`, que `config/db.ts` lea `DATABASE_URL` sin versionar `.env`, y marqué `supertest` como dependencia nueva a avisar al equipo antes de instalar, porque `AGENTS.md` lo exige.

### Paso 4 · Validaciones y errores
- Prompt: tabla consolidada de validaciones por endpoint en `docs/api-pedidos.md` con archivo responsable, código HTTP, mensaje JSON y transiciones de estado.
- Qué revisé: que los mensajes coincidieran exactamente con el contrato y que cada validación indicara su archivo (`validations/pedidos.ts` vs `services/pedidos.ts`).
- Qué corregí y por qué: la IA introdujo `"Datos de entrada inválidos"`, que no estaba en el contrato inicial, y lo agregué al contrato de los 3 endpoints para que no se contradigan. Sumé el orden de evaluación (`400`, `404`, `409`) y el `UPDATE` condicionado a `stock >= cantidad` para evitar stock negativo con pedidos simultáneos.

## Una decisión que tomó el equipo (y no la IA)
Decidí incluir `descuento` en el modelo de datos de los pedidos (`detalle_pedido`).
La IA no lo contemplaba en su primera respuesta.
Las alternativas eran dejarlo fuera de alcance del MVP o agregarlo con restricciones explícitas.
Elegí agregarlo porque en `docs/comparativa-m1.md` probé `descuento: 1.5` en las dos herramientas y ambas devolvieron `-50`, un total negativo. Quise que el diseño de la API cerrara ese bug desde el inicio: la base lo frena con `CHECK (descuento BETWEEN 0 AND 1)` y la API responde `400` `"Descuento inválido"`.

## Qué skill usaría más y por qué
Usaría más `refactor-seguro` porque la refactorización y las buenas prácticas de programación (mantener funciones claras, sin duplicación y respaldadas por tests) son justamente lo más importante para sostener la calidad del código a medida que crece el proyecto.