# Frontend · Catálogo de Productos (`web/`)

Documentación del módulo de catálogo en React + TypeScript estricto + Redux Toolkit para **Feria Andina**, integrado con el contrato de [GET /productos](./api-productos.md).

---

## Estructura en `web/src/`

| Archivo | Responsabilidad |
|---|---|
| `web/src/types/producto.ts` | Tipos del dominio (`ProductoCatalogo`, `RespuestaProductos`, `EstadoCarga`) sin `any`. |
| `web/src/utils/formato.ts` | Utilidad compartida `formatearPrecioPesos` para catálogo y carrito. |
| `web/src/store/catalogoSlice.ts` | Slice `catalogo` con `createAsyncThunk` (`cargarProductosCatalogo`) y manejo de estados `cargando`, `exito` y `error`. |
| `web/src/store/carritoSlice.ts` | Slice `carrito` independiente (`agregarProducto`, `quitarProducto`, `actualizarCantidad`, `vaciarCarrito`), validando tope de stock. |
| `web/src/store/index.ts` | Configuración del store (`crearStore`, `store`, `RootState`, `AppDispatch`) con `catalogo` y `carrito`. |
| `web/src/store/hooks.ts` | Hooks tipados `useAppDispatch` y `useAppSelector`. |
| `web/src/components/TarjetaProducto.tsx` | Tarjeta individual: muestra nombre, precio en pesos, stock (o `Sin stock` cuando `stock === 0`) y acción opcional de agregar al carrito. |
| `web/src/components/TarjetaProducto.module.css` | Estilos aislados con CSS Modules para `TarjetaProducto`. |
| `web/src/components/Catalogo.tsx` | Contenedor conectado al store vía `useAppSelector` y `useAppDispatch`; lista con `key={producto.id}` y despacho al carrito. |
| `web/src/components/Catalogo.module.css` | Estilos aislados con CSS Modules para `Catalogo`. |
| `web/src/components/Carrito.tsx` | Componente separado conectado a `carritoSlice` para ver ítems, ajustar cantidades, quitar productos, vaciar y ver el total en pesos. |
| `web/src/components/Carrito.module.css` | Estilos aislados con CSS Modules para `Carrito`. |
| `web/src/components/TarjetaProducto.test.tsx` | Tests con Testing Library buscando por rol y por texto, incluyendo el caso `stock === 0`. |
| `web/src/components/Catalogo.test.tsx` | Tests de integración del componente `Catalogo` con el store (`cargando`, `exito`, `error`). |
| `web/src/components/Carrito.test.tsx` | Tests de integración entre `Catalogo` y `Carrito` (estado vacío, agregar, tope de stock, disminuir, quitar y vaciar). |

---

## Flujo de datos y estados (`catalogoSlice`)

1. `Catalogo` despacha `cargarProductosCatalogo({ cooperativaId, pagina })` mediante `useAppDispatch`.
2. El thunk consulta `GET /productos?cooperativaId=<id>&pagina=<n>` (por defecto `pagina = 1`).
3. El slice gestiona los tres estados del ciclo asíncrono:
   - `pending` -> `estado: 'cargando'`, `error: null`.
   - `fulfilled` -> `estado: 'exito'`, actualiza `productos`, `pagina` y `porPagina`.
   - `rejected` -> `estado: 'error'`, guarda el mensaje en `error` (proveniente de `{ error }` si la API respondió error HTTP, o un mensaje por defecto).

---

## Reglas visuales de `TarjetaProducto`

- Renderiza `<article aria-label={producto.nombre}>` con encabezado `<h3>` para el nombre.
- Formatea `precio` en pesos argentinos (ej. `$1.500` o `$800,50`).
- Si `stock > 0`, muestra la cantidad disponible (`Stock: <n>`).
- Si `stock === 0`, muestra exactamente el texto **`Sin stock`**.
