import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ProductoCatalogo } from '../types/producto';

export interface ItemCarrito {
  producto: ProductoCatalogo;
  cantidad: number;
}

export interface EstadoCarrito {
  items: ItemCarrito[];
}

const ESTADO_INICIAL: EstadoCarrito = {
  items: [],
};

const carritoSlice = createSlice({
  name: 'carrito',
  initialState: ESTADO_INICIAL,
  reducers: {
    agregarProducto: (state, action: PayloadAction<ProductoCatalogo>) => {
      const producto = action.payload;
      if (producto.stock <= 0) {
        return;
      }

      const existente = state.items.find(
        (item) => item.producto.id === producto.id
      );

      if (existente) {
        if (existente.cantidad < producto.stock) {
          existente.cantidad += 1;
        }
        return;
      }

      state.items.push({ producto, cantidad: 1 });
    },
    quitarProducto: (state, action: PayloadAction<number>) => {
      state.items = state.items.filter(
        (item) => item.producto.id !== action.payload
      );
    },
    actualizarCantidad: (
      state,
      action: PayloadAction<{ productoId: number; cantidad: number }>
    ) => {
      const { productoId, cantidad } = action.payload;
      if (cantidad <= 0) {
        state.items = state.items.filter(
          (item) => item.producto.id !== productoId
        );
        return;
      }

      const existente = state.items.find(
        (item) => item.producto.id === productoId
      );
      if (!existente) {
        return;
      }

      existente.cantidad = Math.min(cantidad, existente.producto.stock);
    },
    vaciarCarrito: (state) => {
      state.items = [];
    },
  },
});

export const {
  agregarProducto,
  quitarProducto,
  actualizarCantidad,
  vaciarCarrito,
} = carritoSlice.actions;

export default carritoSlice.reducer;
