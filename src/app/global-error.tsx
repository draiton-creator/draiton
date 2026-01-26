'use client';
 
import { useEffect } from 'react';
 
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Global error:', error);
  }, [error]);
 
  return (
    <html>
      <body>
        <h2>Algo salió mal!</h2>
        <button onClick={() => reset()}>Intentar de nuevo</button>
      </body>
    </html>
  );
}