# Bitácora M5 · Feria Andina se verifica sola

## README

- Qué falló al seguirlo en limpio: el repositorio no tenía README ni `.env.example`; tampoco tiene un package.json raíz. El README inicial sugería arrancar el frontend pero el package.json de `web/` no declara `dev` ni un bundler, y la API no tenía `start`.
- Qué corregí: documenté la instalación separada con cada lockfile, agregué `.env.example` con valores ficticios y comandos verificables. Para la API se puede compilar y ejecutar `node dist/index.js`. La interfaz web todavía no tiene un comando de servidor declarado.
- Verificación en copia limpia: `web/` pasó instalación, lint y 7 tests. La primera ejecución de `api/` reveló que hacen falta variables de conexión para los tests de integración; agregué PostgreSQL efímero al workflow. La prueba local completa de API queda pendiente porque este entorno no provee PostgreSQL.

## OpenAPI

- Diferencias que encontró la comparación: `api/src/app.ts` monta `GET /productos` y `POST /pedidos`. La nota `docs/api-pedidos.md` también describe `GET /pedidos/:id` y `PATCH /pedidos/:id/estado`, pero `api/src/routes/pedidos.ts` solo registra `POST /`; esos dos endpoints no están implementados y por eso no figuran en el contrato. `GET /productos` requiere `cooperativaId` y acepta `pagina` opcional (predeterminada en 1); `POST /pedidos` tiene límite por IP y puede devolver 400, 404, 409 y 429 además de 201.

## PR y versión

- PR: pendiente; este entorno no tiene `gh` instalado ni una sesión remota disponible.
- Versión nueva y por qué (SemVer): `0.5.0`, incremento menor por agregar documentación operativa, contrato OpenAPI, CI y automatizaciones sin romper las rutas existentes.
- Descripción preparada con el criterio del comando `describir-pr`: qué cambia (README, OpenAPI, workflow y `check`), por qué (repetir instalación y verificación), cómo probar (`npm ci`, `npm run lint`, `npm test` en `web/` y `api/`) y riesgos (el frontend carece de servidor `dev`; CI remoto aún no ejecutado).

## Pipeline

- Corrida en rojo: pendiente de PR/corrida remota; no hay enlace disponible. No rompí tests sin un pipeline remoto verificable.
- Corrida en verde: pendiente de PR/corrida remota; no hay enlace disponible.
- Versiones de acciones revisadas en los repositorios oficiales: `actions/checkout@v4` y `actions/setup-node@v4`. Los tests de integración usan PostgreSQL 16 efímero en CI.

## Automatizaciones

| Tarea | Script o IA | Por qué |
|---|---|---|
| Verificar tipado y tests del módulo | `npm run check` en `web/` y `api/` | Un comando local repetible; no agrega dependencias. |
| Redactar descripción de PR | `.github/prompts/describir-pr.prompt.md` | Ayuda a cubrir qué, por qué, pruebas y riesgos usando solo el diff verificable. |
| Verificar cada PR a `main` | `.github/workflows/ci.yml` | Reinstala con lockfile y corre lint/tests en ambos módulos con permisos de solo lectura. |

- Lo que decidí no automatizar: aprobar cambios, decidir si un cambio es seguro para producción ni inventar resultados/enlaces de pruebas. Requieren revisión humana y evidencia del entorno.
