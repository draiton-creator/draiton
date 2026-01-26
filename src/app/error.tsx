'use client';
 
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
 
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
 
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-4">
      <h2 className="text-2xl font-bold mb-4">Algo salió mal!</h2>
      <p className="text-muted-foreground mb-6">
        Hubo un error al cargar esta página.
      </p>
      <div className="flex gap-4">
        <Button onClick={() => reset()}>
          Intentar de nuevo
        </Button>
        <Button asChild>
          <Link href="/dashboard">
            Volver al Escritorio
          </Link>
        </Button>
      </div>
    </div>
  );
}