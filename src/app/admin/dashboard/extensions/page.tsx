'use client';

import { useState, useEffect } from 'react';
import { Plus, MoreHorizontal, Trash2, FilePenLine, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { AddExtensionDialog } from '@/components/admin/extensions/add-extension-dialog';
import type { Extension } from '@/lib/schemas/extensions';

export default function AdminExtensionsPage() {
  const [extensions, setExtensions] = useState<Extension[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchExtensions = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/extensions');
      if (!response.ok) throw new Error('Failed to fetch extensions');
      const data = await response.json();
      setExtensions(data);
    } catch (error) {
      console.error(error);
      // TODO: Mostrar un toast de error
      alert('Error al cargar las extensiones.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExtensions();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta extensión? Esta acción no se puede deshacer.')) {
      return;
    }
    try {
      const response = await fetch(`/api/admin/extensions?id=${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete extension');
      // TODO: Mostrar toast de éxito
      alert('Extensión eliminada con éxito.');
      fetchExtensions(); // Recargar la lista
    } catch (error) {
      console.error(error);
      // TODO: Mostrar toast de error
      alert('Error al eliminar la extensión.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            Gestión de Extensiones
          </h1>
          <p className="text-muted-foreground">
            Añade, elimina y configura las extensiones disponibles para los usuarios en la plataforma.
          </p>
        </div>
        <div>
          <AddExtensionDialog onExtensionAdded={fetchExtensions}>
            <Button>
                <Plus className="mr-2 h-4 w-4" />
                Añadir Extensión
            </Button>
          </AddExtensionDialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Catálogo de Extensiones</CardTitle>
          <CardDescription>
            Lista de todas las extensiones que se han subido a la plataforma.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Versión</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin" />
                  </TableCell>
                </TableRow>
              ) : extensions.length > 0 ? (
                extensions.map((extension) => (
                  <TableRow key={extension.id}>
                    <TableCell className="font-medium">{extension.name}</TableCell>
                    <TableCell>{extension.version}</TableCell>
                    <TableCell className="capitalize">{extension.type}</TableCell>
                    <TableCell>
                      <Badge variant={extension.active ? 'default' : 'secondary'}>
                        {extension.active ? 'Activa' : 'Inactiva'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Abrir menú</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                          <AddExtensionDialog onExtensionAdded={fetchExtensions} extension={extension}>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                <FilePenLine className="mr-2 h-4 w-4" />
                                Editar
                            </DropdownMenuItem>
                          </AddExtensionDialog>
                          <DropdownMenuItem className="text-red-600" onClick={() => handleDelete(extension.id)}>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No hay extensiones en el catálogo. Sube la primera.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
