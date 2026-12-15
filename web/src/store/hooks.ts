import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from './index';

/**
 * Hook tipado para despachar acciones y thunks de Feria Andina.
 */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();

/**
 * Hook tipado para seleccionar estado del store de Feria Andina.
 */
export const useAppSelector = useSelector.withTypes<RootState>();
