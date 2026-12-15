import { configureStore } from '@reduxjs/toolkit';
import carritoReducer from './carritoSlice';
import catalogoReducer from './catalogoSlice';

/**
 * Crea una instancia del store de Redux (útil tanto en la app como en tests).
 */
export function crearStore() {
  return configureStore({
    reducer: {
      catalogo: catalogoReducer,
      carrito: carritoReducer,
    },
  });
}

export const store = crearStore();

export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
