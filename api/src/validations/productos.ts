import { ErrorHttp, type ConsultaProductos } from '../types/productos.js';

const PATRON_ENTERO_POSITIVO = /^[1-9]\d*$/;

function parsearEnteroPositivo(valor: unknown, mensajeError: string): number {
  if (typeof valor !== 'string' || !PATRON_ENTERO_POSITIVO.test(valor)) {
    throw new ErrorHttp(400, mensajeError);
  }

  const numero = Number(valor);
  if (!Number.isSafeInteger(numero) || numero <= 0) {
    throw new ErrorHttp(400, mensajeError);
  }

  return numero;
}

/**
 * Valida los query params de GET /productos antes de consultar la base de datos.
 */
export function validarConsultaProductos(
  query: Record<string, unknown>
): ConsultaProductos {
  const cooperativaId = parsearEnteroPositivo(
    query.cooperativaId,
    'El parámetro cooperativaId debe ser un entero positivo'
  );

  const pagina =
    query.pagina === undefined
      ? 1
      : parsearEnteroPositivo(
          query.pagina,
          'El parámetro pagina debe ser un entero positivo'
        );

  return { cooperativaId, pagina };
}
