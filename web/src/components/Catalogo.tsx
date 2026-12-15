import { useEffect } from 'react';
import { agregarProducto } from '../store/carritoSlice';
import { cargarProductosCatalogo } from '../store/catalogoSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { TarjetaProducto } from './TarjetaProducto';
import styles from './Catalogo.module.css';

export interface CatalogoProps {
  cooperativaId: number;
  pagina?: number;
}

/**
 * Lista los productos de una cooperativa consultando el slice de catálogo.
 */
export function Catalogo({ cooperativaId, pagina = 1 }: CatalogoProps) {
  const dispatch = useAppDispatch();
  const { productos, estado, error } = useAppSelector(
    (state) => state.catalogo
  );

  useEffect(() => {
    void dispatch(cargarProductosCatalogo({ cooperativaId, pagina }));
  }, [dispatch, cooperativaId, pagina]);

  if (estado === 'cargando') {
    return (
      <section className={styles.catalogo} aria-label="Catálogo de productos">
        <p className={styles.estado} role="status">
          Cargando catálogo...
        </p>
      </section>
    );
  }

  if (estado === 'error') {
    return (
      <section className={styles.catalogo} aria-label="Catálogo de productos">
        <p className={styles.error} role="alert">
          {error ?? 'Ocurrió un error al cargar el catálogo.'}
        </p>
      </section>
    );
  }

  if (estado === 'exito' && productos.length === 0) {
    return (
      <section className={styles.catalogo} aria-label="Catálogo de productos">
        <p className={styles.estado}>
          No hay productos disponibles para esta cooperativa.
        </p>
      </section>
    );
  }

  return (
    <section className={styles.catalogo} aria-label="Catálogo de productos">
      <ul className={styles.lista}>
        {productos.map((producto) => (
          <li key={producto.id} className={styles.item}>
            <TarjetaProducto
              producto={producto}
              onAgregarAlCarrito={(item) => {
                dispatch(agregarProducto(item));
              }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
