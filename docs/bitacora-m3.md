# Bitácora M3 · Catálogo de Feria Andina

## Herramienta usada
Antigravity

## Decisiones sobre el código de la IA
### 1. Endpoint `GET /productos` con arquitectura en capas, SQL parametrizado y tests con Supertest
- Decisión: 🟢 aceptar
- Por qué: cumple con todas las reglas del contrato y de `AGENTS.md`: valida `cooperativaId` obligatorio y `?pagina=` antes de consultar la base (respondiendo `400` con `{ error }`), usa SQL parametrizado (`$1`, `$2`, `$3`) trayendo únicamente `id`, `nombre`, `precio` y `stock` paginados de a 20, convierte `precio` a número, no usa `any`, respeta la estructura `api/src/` y pasa los 13 tests de Supertest más `tsc --noEmit`.
- Qué cambié: nada en el código generado; se incorporó junto con su contrato en `docs/api-productos.md`.

### 2. Catálogo en el front (`catalogoSlice`, `Catalogo`, `TarjetaProducto` y tests con Testing Library)
- Decisión: 🟡 ajustar
- Por qué: la propuesta inicial cubría bien el slice `catalogo` con `createAsyncThunk`, los hooks tipados, CSS Modules, `Sin stock` cuando `stock === 0` y los tests de Testing Library, pero faltaba un carrito de compras separado donde el usuario pudiera agregar productos y gestionar cantidades.
- Qué cambié: sumé el slice independiente `web/src/store/carritoSlice.ts`, el componente separado `web/src/components/Carrito.tsx` (con `Carrito.module.css`), el callback opcional `onAgregarAlCarrito` en `TarjetaProducto` conectado desde `Catalogo` (deshabilitado cuando `stock === 0`), extraje `formatearPrecioPesos` a `web/src/utils/formato.ts` para no duplicar formato, y agregué tests en `Carrito.test.tsx` y `TarjetaProducto.test.tsx`.

### 3. Tipado estricto del mock de base de datos en `api/src/controllers/productos.test.ts`
- Decisión: 🟡 ajustar
- Por qué: al ejecutar `tsc --noEmit` con TypeScript estricto (`noImplicitAny`), `vi.fn` infería `unknown[]` y no era asignable a la firma genérica `ConsultorDb.query<Fila>`. Usar `any` habría ocultado el problema violando `AGENTS.md`.
- Qué cambié: envolví el `vi.fn` dentro de un adaptador tipado en `crearConsultorMock` para conservar la firma genérica de `ConsultorDb` sin usar `any`.

## Prueba de los tests
Realicé dos roturas intencionales y comprobé que las suites las detectaron:

1. **Frontend (`web/src/components/TarjetaProducto.tsx`):** cambié `const sinStock = producto.stock === 0;` por `const sinStock = producto.stock < 0;`. Al correr `cd web; npm test`, fallaron **3 de 7 tests** en los 3 archivos:
   - `TarjetaProducto.test.tsx`: *«muestra «Sin stock» cuando el stock es 0 y deshabilita el botón de agregar»* (no encontró `Sin stock`).
   - `Catalogo.test.tsx`: *«muestra el estado de carga y luego renderiza los productos con TarjetaProducto»* (no encontró `Sin stock`).
   - `Carrito.test.tsx`: *«permite agregar desde Catalogo, ajustar cantidades sin superar el stock, quitar y vaciar»* (`expect(element).toBeDisabled()` falló porque el botón quedó habilitado con stock `0`).
2. **Backend (`api/src/services/productos.ts`):** cambié `const offset = (consulta.pagina - 1) * PRODUCTOS_POR_PAGINA;` por `const offset = consulta.pagina * PRODUCTOS_POR_PAGINA;`. Al correr `cd api; npm test`, fallaron **2 de 13 tests** en `src/controllers/productos.test.ts`:
   - *«devuelve 200 con productos de la cooperativa en la página 1 por defecto y usa SQL parametrizado»* (recibió `OFFSET 20` en lugar de `0`).
   - *«pagina de a 20 productos cuando se indica ?pagina=2»* (recibió `OFFSET 40` en lugar de `20`).

Luego restauré ambos archivos y verifiqué `npm run lint` y `npm test` en `api/` (13/13) y `web/` (7/7) en verde.

## Lo que sumaría al AGENTS.md
- **Backend y PostgreSQL (`/api`):**
  - Todo endpoint nuevo debe incluir su contrato en `docs/`, usar SQL parametrizado (`$1`, `$2`, ...) seleccionando solo las columnas necesarias para el front, y convertir columnas `NUMERIC` de `pg` a `number` en el servicio.
- **Frontend y Redux Toolkit (`/web`):**
  - Separar cada dominio en su propio slice (`catalogo`, `carrito`), usar únicamente `useAppDispatch` y `useAppSelector`, estilizar con CSS Modules y extraer utilidades compartidas (como `formatearPrecioPesos`) para evitar duplicación.
- **Calidad y tests:**
  - Mantener TypeScript estricto también en mocks y archivos de test (sin `any` ni `@ts-ignore`).
  - Exigir que cada nueva funcionalidad incluya verificación con `npm run lint` y `npm test` cubriendo casos borde (`stock === 0`, parámetros faltantes o inválidos `400` y estados de carga/error).