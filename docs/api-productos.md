# Contrato de API · Productos (`GET /productos`)

Documento de contrato para el endpoint de listado paginado de productos del catálogo de **Feria Andina**, alineado con el modelo definido en [api-pedidos.md](./api-pedidos.md) y las convenciones de [AGENTS.md](../AGENTS.md).

---

## Endpoint: `GET /productos`

Devuelve el catálogo paginado de productos activos de una cooperativa, trayendo únicamente las columnas requeridas por el frontend.

### Query params

| Parámetro | Tipo | Obligatorio | Regla | Descripción |
|---|---|---|---|---|
| `cooperativaId` | entero positivo (`>= 1`) | Sí | Cadena de dígitos sin decimales ni signo negativo | Identificador de la cooperativa cuyos productos se consultan |
| `pagina` | entero positivo (`>= 1`) | No (default `1`) | Cadena de dígitos sin decimales ni signo negativo | Número de página; tamaño fijo de 20 productos por página |

### Respuesta `200 OK`

```json
{
  "productos": [
    {
      "id": 10,
      "nombre": "Queso artesanal de cabra",
      "precio": 1500,
      "stock": 12
    },
    {
      "id": 14,
      "nombre": "Miel de montaña 500g",
      "precio": 800,
      "stock": 0
    }
  ],
  "pagina": 1,
  "porPagina": 20
}
```

- Cada ítem de `productos` incluye únicamente:
  - `id` (`number`): identificador del producto (para `key` estable y acciones futuras).
  - `nombre` (`string`): nombre del producto.
  - `precio` (`number`): precio unitario en pesos argentinos (`NUMERIC(12, 2)` convertido a número).
  - `stock` (`number`): stock disponible (`0` cuando no hay unidades disponibles).

### Respuestas de error (`400 Bad Request`)

- Falta `cooperativaId` o no es un entero positivo:
```json
{ "error": "El parámetro cooperativaId debe ser un entero positivo" }
```

- `pagina` presente pero no es un entero positivo:
```json
{ "error": "El parámetro pagina debe ser un entero positivo" }
```

---

## Consulta SQL y seguridad

La capa de servicio (`api/src/services/productos.ts`) ejecuta únicamente consultas parametrizadas con `pg` (`$1`, `$2`, `$3`) y selecciona solo las columnas que consume el frontend:

```sql
SELECT id, nombre, precio, stock
FROM productos
WHERE cooperativa_id = $1 AND activo = TRUE
ORDER BY id ASC
LIMIT $2 OFFSET $3;
```

- `$1`: `cooperativaId` validado.
- `$2`: `20` (constante `PRODUCTOS_POR_PAGINA`).
- `$3`: `(pagina - 1) * 20`.

---

## Arquitectura en `api/src/`

| Capa | Archivo | Responsabilidad |
|---|---|---|
| **Tipos** | `api/src/types/productos.ts` | Tipos de dominio (`ProductoCatalogo`, `RespuestaProductos`, `ConsultaProductos`), `ErrorHttp` y contrato `ConsultorDb`. |
| **Validación** | `api/src/validations/productos.ts` | Valida `cooperativaId` y `pagina` antes de consultar la base; lanza `ErrorHttp(400, ...)`. |
| **Servicio** | `api/src/services/productos.ts` | Ejecuta la consulta SQL parametrizada de 20 filas y mapea `precio` a `number`. |
| **Controlador** | `api/src/controllers/productos.ts` | Lee `req.query`, valida, llama al servicio y responde `200` en JSON. |
| **Ruta** | `api/src/routes/productos.ts` | Monta `GET /` en el router de productos (`/productos`). |
| **Errores** | `api/src/middlewares/errorHandler.ts` | Captura `ErrorHttp` devolviendo `{ error }` con su status HTTP. |
| **Tests** | `api/src/controllers/productos.test.ts` | Tests HTTP con Supertest (casos `200` válidos, paginación y casos `400` inválidos). |
