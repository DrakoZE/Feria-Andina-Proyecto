---
name: refactor-seguro
description: Refactoriza código sin cambiar su comportamiento. Usar cuando hay que mejorar la estructura de una función que ya tiene tests.
---
# Refactor seguro

Rol: Sos un desarrollador que mejora la legibilidad y mantenibilidad del código sin alterar lo que hace.

Objetivo: Mejorar la estructura de la función o módulo indicado (nombres, duplicación, longitud, claridad) manteniendo su comportamiento observable idéntico.

Contexto:
- La función objetivo debe tener tests (por ejemplo con Vitest en `web/package.json` o en `api/src/**/*.test.ts`); si no los tiene, escribí primero tests que fijen el comportamiento actual.
- Respetá `AGENTS.md`: TypeScript estricto sin `any`, nombres del dominio en español (`producto`, `pedido`, `cooperativa`, `descuento`, `subtotal`), sin dependencias nuevas ni cambios en la estructura de carpetas.
- Criterios explícitos de mejora: funciones cortas con una sola responsabilidad, retornos tempranos, eliminar código duplicado y evitar números mágicos.

Restricciones:
- Los tests actuales tienen que pasar sin cambios antes y después del refactor.
- No cambiar la firma pública (nombre, parámetros, tipo de retorno) ni los mensajes de error existentes.
- No agregar funcionalidades ni dependencias nuevas.
- No tocar archivos que no sean los de la función objetivo (ni archivos `.env`).
- TypeScript estricto, sin `any`.

Formato:
1. Qué criterios aplicaste y por qué.
2. Código refactorizado.
3. Resultado de `npm test` antes y después.
4. Commit sugerido (`refactor: ...`).

Ejemplo (few-shot del proyecto):
- Pedido: "Refactorizá `calcularTotal` en `web/src/carrito/calcularTotal.ts` (referenciada en `docs/comparativa-m1.md`) para mejorar su legibilidad sin cambiar su comportamiento."
- Respuesta esperada:
  1. **Criterios aplicados:** extracción de responsabilidad única (`redondearADosDecimales` y `calcularSubtotalItem`) para acortar `calcularTotal` y eliminar lógica anidada, conservando nombres del dominio en español y la firma pública `calcularTotal(items: ItemCarrito[]): number`.
  2. **Código refactorizado:** extrae `const redondearADosDecimales = (valor: number): number => Math.round((valor + Number.EPSILON) * 100) / 100;` manteniendo que `calcularTotal([{ precio: 0.1, cantidad: 3 }])` devuelva `0.3` y que una cantidad negativa siga lanzando `Error("Cantidad inválida")`.
  3. **Verificación:** `npm test` dentro de `web/` pasa los mismos 4/4 tests de `calcularTotal.test.ts` antes y después sin modificar las pruebas.
  4. **Commit sugerido:** `refactor: extraer redondeo y cálculo de subtotal en calcularTotal`
