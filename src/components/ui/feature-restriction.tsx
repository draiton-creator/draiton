
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';

interface FeatureRestrictionProps {
  title?: string;
  message?: string;
  children?: React.ReactNode;
}

export function FeatureRestriction({
  title = 'Función Exclusiva del Plan Pro',
  message = 'Mejora tu plan para acceder a esta y otras funcionalidades avanzadas.',
  children
}: FeatureRestrictionProps) {
  return (
    <div className="relative">
      <div className="opacity-40 blur-sm pointer-events-none transition-opacity duration-300">
        {children}
      </div>
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/30 backdrop-blur-sm">
        <Card className="max-w-md text-center relative z-20">
          <CardContent className="p-8">
            <Lock className="mx-auto h-12 w-12 text-primary" />
            <h3 className="mt-4 text-2xl font-semibold">{title}</h3>
            <p className="mt-2 text-muted-foreground">{message}</p>
            <Button asChild className="mt-6">
              <Link href="/dashboard/configuracion?tab=suscripcion">Ver Planes</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
