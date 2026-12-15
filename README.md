# Feria Andina

Aplicación de catálogo de productos de cooperativas y creación de pedidos. El repositorio contiene dos proyectos independientes: frontend React/TypeScript en `web/` y API Express/TypeScript con PostgreSQL en `api/`.

## Requisitos

- Node.js y npm compatibles con las dependencias declaradas en los package.json.
- PostgreSQL para usar la API.
- No hay `package.json` en la raíz ni archivo `.env.example` en este repositorio. La API lee `DATABASE_URL` desde el entorno (ver `api/src/config/db.ts`). No compartas credenciales.

## Instalación y ejecución

Instalá dependencias en cada proyecto desde la raíz:

```sh
cd web && npm ci
cd ../api && npm ci
```

Para iniciar la API, configurá `DATABASE_URL` en el entorno y ejecutá en `api/` `npm run build` seguido de `node dist/index.js` (el puerto predeterminado es 3000; puede cambiarse con `PORT`). El package.json de `web/` no declara un comando de servidor de desarrollo ni una dependencia de bundler; hoy permite ejecutar lint, tests y verificación TypeScript, pero no levantar una interfaz web independiente.

## Verificación

Ejecutá en cada carpeta (`web/` y `api/`):

```sh
npm ci
npm run lint
npm test
```

`npm run check` ejecuta lint y tests en ese proyecto. `npm run build` compila/verifica TypeScript.

## Estructura

- `web/src/components/`: catálogo, carrito y tarjetas, con sus estilos y pruebas.
- `web/src/store/`: estado Redux del catálogo y carrito.
- `web/src/types/`, `web/src/utils/`: tipos y utilidades del frontend.
- `api/src/routes/`, `controllers/`, `validations/`, `services/`: rutas HTTP y capas de la API.
- `api/src/config/db.ts`: conexión PostgreSQL.
- `docs/`: contratos, notas y bitácoras del proyecto.
- `.github/workflows/`: integración continua.

## API

La especificación OpenAPI está en [`docs/openapi.yaml`](docs/openapi.yaml). Actualmente la aplicación expone `GET /productos` y `POST /pedidos`. La API no incluye autenticación.
