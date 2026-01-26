'use client';

import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function WebPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tighter text-gray-900 dark:text-white">
          Gestión Web IA
        </h1>
        <Button asChild variant="outline">
          <Link href="/dashboard/herramientas-ia">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver al Centro de IA
          </Link>
        </Button>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Sección en Desarrollo</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Esta sección está en desarrollo. Pronto podrás crear, mejorar y gestionar tu presencia online. 
            Analizar el SEO y optimizar el contenido de tu web con la ayuda de IA.
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}