import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type {
  EstadoCarga,
  ProductoCatalogo,
  RespuestaProductos,
} from '../types/producto';

export interface ParametrosCargaCatalogo {
  cooperativaId: number;
  pagina?: number;
  urlBase?: string;
}

export interface EstadoCatalogo {
  productos: ProductoCatalogo[];
  pagina: number;
  porPagina: number;
  estado: EstadoCarga;
  error: string | null;
}

const ESTADO_INICIAL: EstadoCatalogo = {
  productos: [],
  pagina: 1,
  porPagina: 20,
  estado: 'inactivo',
  error: null,
};

function extraerMensajeError(cuerpo: unknown, status: number): string {
  if (
    typeof cuerpo === 'object' &&
    cuerpo !== null &&
    'error' in cuerpo &&
    typeof (cuerpo as { error: unknown }).error === 'string'
  ) {
    return (cuerpo as { error: string }).error;
  }

  return `Error al obtener el catálogo (HTTP ${status})`;
}

/**
 * Obtiene la página de productos de una cooperativa desde GET /productos.
 */
export const cargarProductosCatalogo = createAsyncThunk<
  RespuestaProductos,
  ParametrosCargaCatalogo,
  { rejectValue: string }
>('catalogo/cargarProductos', async (parametros, { rejectWithValue }) => {
  const { cooperativaId, pagina = 1, urlBase = '' } = parametros;
  const query = new URLSearchParams({
    cooperativaId: String(cooperativaId),
    pagina: String(pagina),
  });

  try {
    const respuesta = await fetch(`${urlBase}/productos?${query.toString()}`);
    const cuerpo: unknown = await respuesta.json().catch(() => null);

    if (!respuesta.ok) {
      return rejectWithValue(extraerMensajeError(cuerpo, respuesta.status));
    }

    return cuerpo as RespuestaProductos;
  } catch (err) {
    const mensaje =
      err instanceof Error ? err.message : 'Error de red al cargar el catálogo';
    return rejectWithValue(mensaje);
  }
});

const catalogoSlice = createSlice({
  name: 'catalogo',
  initialState: ESTADO_INICIAL,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarProductosCatalogo.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(cargarProductosCatalogo.fulfilled, (state, action) => {
        state.estado = 'exito';
        state.productos = action.payload.productos;
        state.pagina = action.payload.pagina;
        state.porPagina = action.payload.porPagina;
        state.error = null;
      })
      .addCase(cargarProductosCatalogo.rejected, (state, action) => {
        state.estado = 'error';
        state.error =
          action.payload ??
          action.error.message ??
          'Error al cargar el catálogo';
      });
  },
});

export default catalogoSlice.reducer;
