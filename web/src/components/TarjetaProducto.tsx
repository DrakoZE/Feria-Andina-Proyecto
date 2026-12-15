import type { ProductoCatalogo } from '../types/producto';
import { formatearPrecioPesos } from '../utils/formato';
import styles from './TarjetaProducto.module.css';

export interface TarjetaProductoProps {
  producto: ProductoCatalogo;
  onAgregarAlCarrito?: (producto: ProductoCatalogo) => void;
}

/**
 * Muestra la información principal de un producto del catálogo.
 */
export function TarjetaProducto({
  producto,
  onAgregarAlCarrito,
}: TarjetaProductoProps) {
  const sinStock = producto.stock === 0;

  return (
    <article className={styles.tarjeta} aria-label={producto.nombre}>
      <h3 className={styles.nombre}>{producto.nombre}</h3>
      <p className={styles.precio}>{formatearPrecioPesos(producto.precio)}</p>
      {sinStock ? (
        <p className={styles.sinStock}>Sin stock</p>
      ) : (
        <p className={styles.stock}>Stock: {producto.stock}</p>
      )}
      {onAgregarAlCarrito ? (
        <button
          type="button"
          className={styles.botonAgregar}
          disabled={sinStock}
          onClick={() => onAgregarAlCarrito(producto)}
        >
          Agregar al carrito
        </button>
      ) : null}
    </article>
  );
}
