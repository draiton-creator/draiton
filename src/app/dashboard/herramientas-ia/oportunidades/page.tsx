
'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Lightbulb, Newspaper, Users, Bookmark } from 'lucide-react';
import { motion } from 'framer-motion';
import { BusinessIdeaGenerator } from './business-idea-generator';
import { GrantFinder } from './components/grant-finder';
import { SavedGrantsLibrary } from './components/saved-grants-library';

const PageHeader = () => (
    <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-2 mb-8"
    >
        <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/10 rounded-xl border border-blue-500/20">
                <Lightbulb className="h-6 w-6 text-blue-500" />
            </div>
            <h1 className="text-4xl font-bold tracking-tighter text-gray-900 dark:text-white">
                Oportunidades de Negocio
            </h1>
        </div>
        <p className="text-lg text-muted-foreground max-w-3xl pl-16">
            Herramientas de descubrimiento para encontrar nuevas vías de crecimiento, financiación y clientes.
        </p>
    </motion.div>
);

const PlaceholderContent = ({ title }: { title: string }) => (
    <div className="flex flex-col items-center justify-center h-96 bg-gray-100 dark:bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-700">
        <h3 className="text-xl font-bold text-gray-700 dark:text-gray-300">{title}</h3>
        <p className="text-sm text-muted-foreground mt-2">Este componente se implementará a continuación.</p>
    </div>
);

export default function OportunidadesPage() {
    return (
        <div className="h-full">
            <PageHeader />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
            >
                <Tabs defaultValue="ideas" className="w-full">
                    <TabsList className="grid w-full grid-cols-4 max-w-3xl mx-auto h-14 p-2 rounded-2xl bg-gray-100/80 dark:bg-gray-800/80">
                        <TabsTrigger value="ideas" className="rounded-xl h-full text-sm font-bold flex items-center gap-2">
                            <Lightbulb className="h-4 w-4" /> Generador de Ideas
                        </TabsTrigger>
                        <TabsTrigger value="ayudas" className="rounded-xl h-full text-sm font-bold flex items-center gap-2">
                            <Newspaper className="h-4 w-4" /> Buscador de Ayudas
                        </TabsTrigger>
                        <TabsTrigger value="biblioteca" className="rounded-xl h-full text-sm font-bold flex items-center gap-2">
                            <Bookmark className="h-4 w-4" /> Biblioteca
                        </TabsTrigger>
                        <TabsTrigger value="clientes" className="rounded-xl h-full text-sm font-bold flex items-center gap-2">
                            <Users className="h-4 w-4" /> Buscador de Clientes
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="ideas" className="mt-8">
                        <BusinessIdeaGenerator />
                    </TabsContent>
                    <TabsContent value="ayudas" className="mt-8">
                        <GrantFinder />
                    </TabsContent>
                    <TabsContent value="biblioteca" className="mt-8">
                        <SavedGrantsLibrary />
                    </TabsContent>
                    <TabsContent value="clientes" className="mt-8">
                        <PlaceholderContent title="Buscador de Clientes Potenciales" />
                        {/* <ClientFinder /> */}
                    </TabsContent>
                </Tabs>
            </motion.div>
        </div>
    );
}
