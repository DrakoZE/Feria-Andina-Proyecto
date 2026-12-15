/**
 * Formatea un monto numérico en pesos argentinos sin decimales innecesarios.
 */
export function formatearPrecioPesos(precio: number): string {
  const decimales = Number.isInteger(precio) ? 0 : 2;
  const valorFormateado = precio.toLocaleString('es-AR', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: 2,
  });

  return `$${valorFormateado}`;
}
