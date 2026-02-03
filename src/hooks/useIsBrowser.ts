import { useState, useEffect } from 'react';

/**
 * Hook personalizado para determinar si estamos en el navegador (cliente)
 * Esto ayuda a evitar problemas de hidratación al diferenciar entre
 * renderizado en servidor y en cliente
 */
export function useIsBrowser() {
  const [isBrowser, setIsBrowser] = useState(false);

  useEffect(() => {
    setIsBrowser(typeof window !== 'undefined');
  }, []);

  return isBrowser;
}