import {
  actualizarCantidad,
  quitarProducto,
  vaciarCarrito,
} from '../store/carritoSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { formatearPrecioPesos } from '../utils/formato';
import styles from './Carrito.module.css';

/**
 * Carrito de compras independiente conectado al slice de carrito.
 */
export function Carrito() {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.carrito.items);

  const total = items.reduce(
    (acumulado, item) => acumulado + item.producto.precio * item.cantidad,
    0
  );

  return (
    <aside className={styles.carrito} aria-label="Carrito de compras">
      <h2 className={styles.titulo}>Carrito de compras</h2>

      {items.length === 0 ? (
        <p className={styles.vacio}>Tu carrito está vacío.</p>
      ) : (
        <>
          <ul className={styles.lista}>
            {items.map((item) => (
              <li key={item.producto.id} className={styles.item}>
                <div className={styles.info}>
                  <span className={styles.nombre}>{item.producto.nombre}</span>
                  <span className={styles.subtotal}>
                    {formatearPrecioPesos(item.producto.precio * item.cantidad)}
                  </span>
                </div>

                <div className={styles.controles}>
                  <button
                    type="button"
                    className={styles.botonCantidad}
                    aria-label={`Disminuir cantidad de ${item.producto.nombre}`}
                    onClick={() =>
                      dispatch(
                        actualizarCantidad({
                          productoId: item.producto.id,
                          cantidad: item.cantidad - 1,
                        })
                      )
                    }
                  >
                    -
                  </button>
                  <span>{item.cantidad}</span>
                  <button
                    type="button"
                    className={styles.botonCantidad}
                    aria-label={`Aumentar cantidad de ${item.producto.nombre}`}
                    disabled={item.cantidad >= item.producto.stock}
                    onClick={() =>
                      dispatch(
                        actualizarCantidad({
                          productoId: item.producto.id,
                          cantidad: item.cantidad + 1,
                        })
                      )
                    }
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className={styles.botonQuitar}
                    aria-label={`Quitar ${item.producto.nombre} del carrito`}
                    onClick={() => dispatch(quitarProducto(item.producto.id))}
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className={styles.resumen}>
            <p className={styles.total}>
              Total: {formatearPrecioPesos(total)}
            </p>
            <button
              type="button"
              className={styles.botonVaciar}
              onClick={() => dispatch(vaciarCarrito())}
            >
              Vaciar carrito
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
