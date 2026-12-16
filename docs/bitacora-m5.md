# Bitácora M5 · Feria Andina se verifica sola

## README

- Qué falló al seguirlo en limpio: el repositorio no tenía un `package.json` raíz ni `.env.example`. El README inicial también daba a entender que se podía iniciar la interfaz, pero `web/package.json` no tiene comando `dev` ni dependencia de bundler. La API tampoco tenía comando `start`.
- Qué corregí: documenté la instalación por separado con cada lockfile, agregué `.env.example` con valores ficticios y expliqué cómo compilar e iniciar la API con `npm run build` y `node dist/index.js`. Dejé explícito que la interfaz web todavía no tiene un servidor de desarrollo declarado.
- Verificación en copia limpia: `web/` pasó `npm ci`, lint y sus 7 tests. `api/` pasó lint; los tests de integración requieren PostgreSQL. Por eso el workflow configura PostgreSQL 16 efímero para la corrida de CI. La API se instala con su lockfile.

## OpenAPI

- Diferencias que encontró la comparación: `api/src/app.ts` monta `GET /productos` y `POST /pedidos`. La nota `docs/api-pedidos.md` también describe `GET /pedidos/:id` y `PATCH /pedidos/:id/estado`, pero `api/src/routes/pedidos.ts` solo registra `POST /`; esos dos endpoints no están implementados y no figuran en `docs/openapi.yaml`. `GET /productos` requiere `cooperativaId` y acepta `pagina` opcional (predeterminada en 1). `POST /pedidos` puede responder 201, 400, 404, 409 o 429.

## PR y versión

- PR de documentación, OpenAPI y CI: https://github.com/DrakoZE/Feria-Andina-Proyecto/pull/4.
- PR de comprobación roja/verde: https://github.com/DrakoZE/Feria-Andina-Proyecto/pull/6.
- Versión nueva y por qué (SemVer): `0.5.0`, incremento menor porque se incorporan documentación operativa, contrato OpenAPI, CI y automatizaciones sin cambiar el comportamiento existente de la API.
- Descripción del PR: se redactó con las secciones qué cambia, por qué, cómo probarlo y riesgos. Para probar, ejecutar `npm ci`, `npm run lint` y `npm test` dentro de `web/` y `api/`. Riesgo conocido: la interfaz web aún no tiene comando para iniciar un servidor de desarrollo.

## Pipeline

- Corrida en rojo:(https://github.com/DrakoZE/Feria-Andina-Proyecto/actions/runs/49818714163). Se agregó temporalmente un test intencionalmente fallido (`expect(true).toBe(false)`) en la rama de prueba para comprobar que CI detecta el fallo. No se mergeó ese estado.
- Corrida en verde: https://github.com/DrakoZE/Feria-Andina-Proyecto/actions/runs/49819868042. Se quitó el test temporal, se actualizó el mismo PR y CI volvió a ejecutarse en verde.
- El workflow instala dependencias, ejecuta lint y tests para `web/` y `api/`; los tests de integración de API usan PostgreSQL 16 efímero. Las acciones `actions/checkout@v4` y `actions/setup-node@v4` se contrastaron con sus repositorios oficiales.

## Automatizaciones

| Tarea | Script o IA | Por qué |
|---|---|---|
| Verificar tipado y tests del módulo | `npm run check` en `web/` y `api/` | Ejecuta lint y tests con un comando repetible, sin agregar dependencias. |
| Redactar descripción de PR | `.github/prompts/describir-pr.prompt.md` | Ayuda a cubrir qué, por qué, cómo probar y riesgos basándose en el diff. |
| Verificar cambios antes de integrar | `.github/workflows/ci.yml` | Reinstala desde lockfiles y corre lint/tests en cada PR a las ramas configuradas. |

- Lo que decidí no automatizar: aprobar cambios ni decidir si son seguros para producción. Esas decisiones requieren revisión humana.
