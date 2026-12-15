# Diseño de la API de Pedidos · Feria Andina (MVP)

Documento de diseño aprobado mediante cadena incremental de prompts para la API de pedidos de Feria Andina (Node + Express + PostgreSQL + TypeScript estricto).

> **Alcance del MVP:** gestión de pedidos vinculados a cooperativas y productos existentes. No incluye autenticación de usuarios, pasarela de pagos ni carrito persistente en base de datos.

---

## 1. Modelo de datos (PostgreSQL)

El modelo representa cuatro entidades principales con claves primarias y foráneas explícitas. Los montos monetarios usan `NUMERIC` (nunca `FLOAT`) para evitar errores de redondeo.

### Diagrama de relaciones

```text
cooperativas (1) ────< (N) productos
cooperativas (1) ────< (N) pedidos
pedidos      (1) ────< (N) detalle_pedido >──── (1) productos
```

### Definición de tablas

#### `cooperativas`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador único de la cooperativa |
| `nombre` | `VARCHAR(120)` | `NOT NULL` | Nombre de la cooperativa |
| `localidad` | `VARCHAR(120)` | `NOT NULL` | Ciudad o región andina |
| `contacto` | `VARCHAR(160)` | `NOT NULL` | Canal de contacto (teléfono o correo) |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Fecha de alta |

#### `productos`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador único del producto |
| `cooperativa_id` | `INTEGER` | `NOT NULL REFERENCES cooperativas(id)` | Cooperativa productora |
| `nombre` | `VARCHAR(140)` | `NOT NULL` | Nombre del producto |
| `precio` | `NUMERIC(12, 2)` | `NOT NULL CHECK (precio > 0)` | Precio unitario vigente |
| `stock` | `INTEGER` | `NOT NULL CHECK (stock >= 0)` | Unidades disponibles |
| `activo` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Si está disponible para pedidos |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Fecha de alta |

#### `pedidos`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador único del pedido |
| `cooperativa_id` | `INTEGER` | `NOT NULL REFERENCES cooperativas(id)` | Cooperativa que recibe el pedido |
| `nombre_comprador` | `VARCHAR(120)` | `NOT NULL` | Nombre de quien realiza el pedido |
| `contacto_comprador` | `VARCHAR(160)` | `NOT NULL` | Teléfono o correo de contacto |
| `estado` | `VARCHAR(20)` | `NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'confirmado', 'preparando', 'enviado', 'entregado', 'cancelado'))` | Estado actual del pedido |
| `total` | `NUMERIC(12, 2)` | `NOT NULL CHECK (total >= 0)` | Suma de subtotales; calculado por el servicio |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Fecha de creación |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Última actualización de estado |

#### `detalle_pedido`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador del ítem de pedido |
| `pedido_id` | `INTEGER` | `NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE` | Pedido al que pertenece |
| `producto_id` | `INTEGER` | `NOT NULL REFERENCES productos(id)` | Producto solicitado |
| `cantidad` | `INTEGER` | `NOT NULL CHECK (cantidad > 0)` | Cantidad entera de unidades |
| `precio_unitario` | `NUMERIC(12, 2)` | `NOT NULL CHECK (precio_unitario > 0)` | Precio congelado al momento de crear el pedido |
| `descuento` | `NUMERIC(5, 4)` | `NOT NULL DEFAULT 0 CHECK (descuento BETWEEN 0 AND 1)` | Proporción de descuento (0 a 1) |
| `subtotal` | `NUMERIC(12, 2)` | `NOT NULL CHECK (subtotal >= 0)` | `ROUND(cantidad * precio_unitario * (1 - descuento), 2)` |

> **Regla de negocio clave:** `precio_unitario`, `subtotal` y `pedidos.total` los calcula siempre el servicio en el servidor a partir de los precios vigentes en `productos` y el `descuento` validado; el cliente nunca envía precios ni totales.

---

## 2. Contrato de endpoints

Base path: `/pedidos` (JSON en request y response).

### 2.1 Crear pedido — `POST /pedidos`

Crea un pedido para una cooperativa, descuenta el stock de cada producto dentro de una transacción, guarda `precio_unitario`, `descuento` y `subtotal` en `detalle_pedido`, y calcula `total` en el servidor.

**Request Body**
```json
{
  "cooperativaId": 1,
  "nombreComprador": "Lucía Quispe",
  "contactoComprador": "lucia.quispe@ejemplo.com",
  "items": [
    {
      "productoId": 10,
      "cantidad": 2,
      "descuento": 0.1
    },
    {
      "productoId": 14,
      "cantidad": 2
    }
  ]
}
```
- `cooperativaId`: entero positivo requerido.
- `nombreComprador`: string no vacío requerido (máx. 120 caracteres).
- `contactoComprador`: string no vacío requerido (máx. 160 caracteres).
- `items`: arreglo no vacío de ítems sin `productoId` repetidos:
  - `productoId`: entero positivo requerido.
  - `cantidad`: entero mayor que 0 requerido.
  - `descuento`: número opcional entre `0` y `1` inclusive, con un máximo de 4 decimales (por defecto `0`).

**Respuesta `201 Created`**
*(Ejemplo: ítem 1 con `precioUnitario: 1500`, `cantidad: 2`, `descuento: 0.1` -> `subtotal: 2700`; ítem 2 con `precioUnitario: 800`, `cantidad: 2`, `descuento: 0` -> `subtotal: 1600`; `total: 2700 + 1600 = 4300`.)*
```json
{
  "id": 101,
  "cooperativaId": 1,
  "nombreComprador": "Lucía Quispe",
  "contactoComprador": "lucia.quispe@ejemplo.com",
  "estado": "pendiente",
  "total": 4300,
  "creadoEn": "2026-12-14T18:30:00.000Z",
  "actualizadoEn": "2026-12-14T18:30:00.000Z",
  "items": [
    {
      "id": 1,
      "productoId": 10,
      "nombreProducto": "Queso artesanal de cabra",
      "cantidad": 2,
      "precioUnitario": 1500,
      "descuento": 0.1,
      "subtotal": 2700
    },
    {
      "id": 2,
      "productoId": 14,
      "nombreProducto": "Miel de montaña 500g",
      "cantidad": 2,
      "precioUnitario": 800,
      "descuento": 0,
      "subtotal": 1600
    }
  ]
}
```

**Errores de `POST /pedidos`**

- `429 Too Many Requests` — La IP supera 10 solicitudes de creación de pedidos por minuto. La respuesta incluye `Retry-After` con los segundos restantes:
```json
{ "error": "Demasiados pedidos desde esta conexión. Intentá de nuevo más tarde." }
```

- `400 Bad Request` — Cuerpo ausente, campos obligatorios faltantes, tipos inválidos o `productoId` duplicado:
```json
{ "error": "Datos de entrada inválidos" }
```

- `400 Bad Request` — `items` ausente o vacío:
```json
{ "error": "El pedido debe tener al menos un producto" }
```

- `400 Bad Request` — `cantidad` negativa, cero, decimal o no numérica:
```json
{ "error": "Cantidad inválida" }
```

- `400 Bad Request` — `descuento` no numérico, menor que `0`, mayor que `1` o con más de 4 decimales:
```json
{ "error": "Descuento inválido" }
```

- `400 Bad Request` — Algún producto no pertenece a `cooperativaId`:
```json
{ "error": "Todos los productos deben pertenecer a la misma cooperativa" }
```

- `404 Not Found` — No existe la cooperativa:
```json
{ "error": "Cooperativa no encontrada" }
```

- `404 Not Found` — No existe alguno de los productos o está inactivo:
```json
{ "error": "Producto no encontrado" }
```

- `409 Conflict` — Stock disponible menor que la cantidad pedida:
```json
{ "error": "Stock insuficiente" }
```

---

### 2.2 Consultar pedido — `GET /pedidos/:id`

Devuelve el detalle completo de un pedido por su identificador.

**Parámetros de ruta**
- `id`: entero positivo.

**Respuesta `200 OK`**
```json
{
  "id": 101,
  "cooperativaId": 1,
  "nombreCooperativa": "Cooperativa Valle Calchaquí",
  "nombreComprador": "Lucía Quispe",
  "contactoComprador": "lucia.quispe@ejemplo.com",
  "estado": "pendiente",
  "total": 4300,
  "creadoEn": "2026-12-14T18:30:00.000Z",
  "actualizadoEn": "2026-12-14T18:30:00.000Z",
  "items": [
    {
      "id": 1,
      "productoId": 10,
      "nombreProducto": "Queso artesanal de cabra",
      "cantidad": 2,
      "precioUnitario": 1500,
      "descuento": 0.1,
      "subtotal": 2700
    },
    {
      "id": 2,
      "productoId": 14,
      "nombreProducto": "Miel de montaña 500g",
      "cantidad": 2,
      "precioUnitario": 800,
      "descuento": 0,
      "subtotal": 1600
    }
  ]
}
```

**Errores de `GET /pedidos/:id`**

- `400 Bad Request` — `id` no es un entero positivo:
```json
{ "error": "Datos de entrada inválidos" }
```

- `404 Not Found` — No existe un pedido con ese `id`:
```json
{ "error": "Pedido no encontrado" }
```

---

### 2.3 Cambiar estado de un pedido — `PATCH /pedidos/:id/estado`

Actualiza el estado del pedido respetando las transiciones permitidas. Si el pedido pasa a `cancelado`, repone automáticamente el stock de todos sus ítems dentro de la misma transacción.

**Parámetros de ruta**
- `id`: entero positivo.

**Request Body**
```json
{
  "estado": "confirmado"
}
```

**Transiciones de estado permitidas**
| Estado actual | Estados destino permitidos | Efecto en stock |
|---|---|---|
| `pendiente` | `confirmado`, `cancelado` | Si pasa a `cancelado`, repone stock |
| `confirmado` | `preparando`, `cancelado` | Si pasa a `cancelado`, repone stock |
| `preparando` | `enviado`, `cancelado` | Si pasa a `cancelado`, repone stock |
| `enviado` | `entregado` | Sin cambios |
| `entregado` | *(ninguno — estado final)* | Sin cambios |
| `cancelado` | *(ninguno — estado final)* | Sin cambios |

**Respuesta `200 OK`**
```json
{
  "id": 101,
  "estado": "confirmado",
  "actualizadoEn": "2026-12-14T18:45:00.000Z"
}
```

**Errores de `PATCH /pedidos/:id/estado`**

- `400 Bad Request` — `id` inválido o cuerpo sin campo `estado` válido como string:
```json
{ "error": "Datos de entrada inválidos" }
```

- `400 Bad Request` — `estado` no pertenece a los valores del dominio (`pendiente`, `confirmado`, `preparando`, `enviado`, `entregado`, `cancelado`):
```json
{ "error": "Estado inválido" }
```

- `404 Not Found` — No existe el pedido:
```json
{ "error": "Pedido no encontrado" }
```

- `409 Conflict` — La transición desde el estado actual al solicitado no está permitida:
```json
{ "error": "Transición de estado no permitida" }
```

---

## 3. Estructura en Express (`api/`)

Siguiendo las convenciones de `AGENTS.md` (TypeScript estricto sin `any`, nombres del dominio en español, sin modificar la estructura raíz ni leer/versionar `.env`):

```text
api/
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts                  # Levanta el servidor HTTP en el puerto configurado
    ├── app.ts                    # Configura Express (json, rutas, errorHandler) y exporta `app`
    ├── config/
    │   └── db.ts                 # Pool de PostgreSQL leyendo process.env.DATABASE_URL
    ├── types/
    │   └── pedidos.ts            # Interfaces de dominio, DTOs y tipos de errores HTTP
    ├── routes/
    │   └── pedidos.ts            # Router de Express: POST /, GET /:id, PATCH /:id/estado
    ├── validations/
    │   ├── pedidos.ts            # Validaciones de entrada (body, params, tipos, rangos)
    │   └── pedidos.test.ts       # Tests unitarios de validaciones
    ├── controllers/
    │   ├── pedidos.ts            # crearPedido, obtenerPedido, cambiarEstadoPedido
    │   └── pedidos.test.ts       # Tests de integración HTTP sobre `app`
    ├── services/
    │   ├── pedidos.ts            # Lógica de negocio, cálculo de totales y transacciones SQL
    │   └── pedidos.test.ts       # Tests unitarios del servicio (transiciones, totales, stock)
    └── middlewares/
        └── errorHandler.ts       # Traduce errores de dominio (ErrorHttp) a HTTP + JSON
```

### Responsabilidad por capa y mapeo de endpoints

| Capa | Archivo | Responsabilidad |
|---|---|---|
| **Rutas** | `api/src/routes/pedidos.ts` | Mapea `POST /pedidos` → `crearPedido`, `GET /pedidos/:id` → `obtenerPedido`, `PATCH /pedidos/:id/estado` → `cambiarEstadoPedido`. |
| **Validaciones** | `api/src/validations/pedidos.ts` | Valida parámetros de ruta y cuerpos (`validarCrearPedido`, `validarIdPedido`, `validarCambioEstado`) antes de consultar la base; lanza `ErrorHttp(400, ...)`. |
| **Controladores** | `api/src/controllers/pedidos.ts` | Extrae `req.params` y `req.body`, invoca validaciones y servicio, y responde con `201` o `200` en JSON; delega errores a `next(err)`. |
| **Servicios** | `api/src/services/pedidos.ts` | Ejecuta consultas SQL parametrizadas y transacciones (`BEGIN` / `COMMIT` / `ROLLBACK`): verifica cooperativa y productos (`404` / `400`), descuenta stock de forma atómica (`409`), calcula `subtotal` y `total`, consulta el pedido con sus ítems, valida transiciones (`409`) y repone stock al cancelar. |
| **Base de datos** | `api/src/config/db.ts` | Inicializa `Pool` de `pg` usando `process.env.DATABASE_URL`. El archivo `.env` local nunca se versiona ni se lee desde prompts o repositorios. |
| **Errores** | `api/src/middlewares/errorHandler.ts` | Captura `ErrorHttp` devolviendo `{ error }` con su status; para errores no controlados responde `500` con `{ error: "Error interno del servidor" }`. |

> **Aviso de dependencias (`AGENTS.md`):** cuando se implemente `api/`, además del stack base (`express`, `pg`, `typescript`, `vitest`), será necesario avisar al equipo antes de instalar `supertest` y `@types/supertest` para los tests HTTP de `api/src/controllers/pedidos.test.ts`.

---

## 4. Validaciones, orden de evaluación y manejo de errores

### Orden de evaluación en cada petición

1. **Validación sintáctica y de rango (`400 Bad Request`)** en `api/src/validations/pedidos.ts`: no toca la base de datos.
2. **Validación de existencia e integridad de dominio (`404 Not Found` / `400 Bad Request`)** en `api/src/services/pedidos.ts`: verifica que la cooperativa exista, que los productos existan/estén activos y que pertenezcan a la cooperativa.
3. **Reglas de negocio y concurrencia (`409 Conflict`)** en `api/src/services/pedidos.ts`: descuenta stock condicionado y valida transiciones de estado.

### Tabla consolidada de validaciones y códigos HTTP

| Endpoint | Validación / Condición | Archivo | HTTP | Mensaje JSON (`error`) |
|---|---|---|---|---|
| `POST /pedidos` | Body ausente, campos requeridos faltantes (`cooperativaId`, `nombreComprador`, `contactoComprador`), `cooperativaId` o `productoId` no entero positivo, o `productoId` repetido | `api/src/validations/pedidos.ts` | `400` | `"Datos de entrada inválidos"` |
| `POST /pedidos` | `items` ausente, no es arreglo o está vacío (`length === 0`) | `api/src/validations/pedidos.ts` | `400` | `"El pedido debe tener al menos un producto"` |
| `POST /pedidos` | `cantidad` menor o igual a `0`, decimal o no numérica (`!Number.isInteger(cantidad) \|\| cantidad <= 0`) | `api/src/validations/pedidos.ts` | `400` | `"Cantidad inválida"` |
| `POST /pedidos` | `descuento` presente y no numérico, `< 0`, `> 1` o con más de 4 decimales (la columna es `NUMERIC(5, 4)`) | `api/src/validations/pedidos.ts` | `400` | `"Descuento inválido"` |
| `POST /pedidos` | No existe la `cooperativaId` en `cooperativas` | `api/src/services/pedidos.ts` | `404` | `"Cooperativa no encontrada"` |
| `POST /pedidos` | Algún `productoId` no existe en `productos` o tiene `activo = false` | `api/src/services/pedidos.ts` | `404` | `"Producto no encontrado"` |
| `POST /pedidos` | Algún producto tiene `productos.cooperativa_id !== cooperativaId` | `api/src/services/pedidos.ts` | `400` | `"Todos los productos deben pertenecer a la misma cooperativa"` |
| `POST /pedidos` | `UPDATE productos SET stock = stock - $1 WHERE id = $2 AND stock >= $1` no actualiza filas | `api/src/services/pedidos.ts` | `409` | `"Stock insuficiente"` |
| `POST /pedidos` | La IP supera 10 solicitudes de creación de pedidos en una ventana de 60 segundos | `api/src/middlewares/limitadorPedidos.ts` | `429` | `"Demasiados pedidos desde esta conexión. Intentá de nuevo más tarde."` |
| `GET /pedidos/:id` | `:id` no es un entero positivo | `api/src/validations/pedidos.ts` | `400` | `"Datos de entrada inválidos"` |
| `GET /pedidos/:id` | No existe registro en `pedidos` con ese `id` | `api/src/services/pedidos.ts` | `404` | `"Pedido no encontrado"` |
| `PATCH /pedidos/:id/estado` | `:id` inválido o `req.body.estado` ausente o no string | `api/src/validations/pedidos.ts` | `400` | `"Datos de entrada inválidos"` |
| `PATCH /pedidos/:id/estado` | `estado` no está en `['pendiente', 'confirmado', 'preparando', 'enviado', 'entregado', 'cancelado']` | `api/src/validations/pedidos.ts` | `400` | `"Estado inválido"` |
| `PATCH /pedidos/:id/estado` | No existe registro en `pedidos` con ese `id` | `api/src/services/pedidos.ts` | `404` | `"Pedido no encontrado"` |
| `PATCH /pedidos/:id/estado` | `estado` destino no está permitido desde el estado actual | `api/src/services/pedidos.ts` | `409` | `"Transición de estado no permitida"` |

### Control de concurrencia de stock

Para evitar condiciones de carrera cuando dos pedidos simultáneos solicitan las últimas unidades de un mismo producto, `api/src/services/pedidos.ts` ejecuta dentro de una transacción PostgreSQL (`BEGIN` / `COMMIT` / `ROLLBACK`):

```sql
UPDATE productos
SET stock = stock - $1
WHERE id = $2 AND stock >= $1
RETURNING id, stock;
```

Si la consulta devuelve `0` filas (tras haber verificado que el producto existe y está activo), la transacción ejecuta `ROLLBACK` y el servicio lanza `ErrorHttp(409, "Stock insuficiente")`. De este modo la base de datos garantiza atomicidad y el `CHECK (stock >= 0)` nunca se viola.
