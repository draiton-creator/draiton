'use client';

import { useContext, useState } from 'react';
import { AuthContext } from '@/context/auth-context';
import { Loader2, ShieldAlert } from 'lucide-react';
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarFooter } from '@/components/ui/sidebar';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useContext(AuthContext);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="flex h-screen items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <ShieldAlert className="h-6 w-6 text-destructive" />
            <h2 className="text-xl font-bold">Acceso Denegado</h2>
          </div>
          <p className="text-muted-foreground mb-4">
            No tienes permisos para acceder a esta sección.
          </p>
          <p className="text-sm text-muted-foreground mb-6">
            El panel de administración es exclusivo para usuarios con rol de administrador.
          </p>
          <Button asChild>
            <Link href="/dashboard">Volver al Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen overflow-hidden">
        <Sidebar className="border-r">
          <SidebarHeader className="p-4 flex justify-center border-b">
            <Link href="/dashboard" className="flex items-center gap-2">
              <Image
                src="https://firebasestorage.googleapis.com/v0/b/emprende-total.firebasestorage.app/o/logo1.jpg?alt=media&token=a1592962-ac39-48cb-8cc1-55d21909329e"
                alt="Draiton Logo"
                width={110}
                height={40}
                className="h-8 w-auto"
              />
            </Link>
          </SidebarHeader>
          <SidebarContent className="p-4">
            <SidebarMenu>
              <SidebarMenuItem>
                <Link href="/admin/dashboard">
                  <SidebarMenuButton
                    isActive={true}
                    className="w-full justify-start"
                  >
                    <span>Panel de Administración</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Link href="/admin/dashboard?tab=users">
                  <SidebarMenuButton
                    className="w-full justify-start"
                  >
                    <span>Gestión de Usuarios</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Link href="/admin/dashboard?tab=analytics">
                  <SidebarMenuButton
                    className="w-full justify-start"
                  >
                    <span>Analíticas</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Link href="/admin/dashboard?tab=content">
                  <SidebarMenuButton
                    className="w-full justify-start"
                  >
                    <span>Gestión de Contenido</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Link href="/admin/dashboard?tab=settings">
                  <SidebarMenuButton
                    className="w-full justify-start"
                  >
                    <span>Configuración</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter className="p-4 border-t">
            <div className="text-center text-sm text-muted-foreground">
              Panel de Administración
            </div>
          </SidebarFooter>
        </Sidebar>

        <div className="flex flex-col flex-1 overflow-hidden">
          <main className="flex-1 overflow-y-auto p-4 bg-muted/30">
            <div className="w-full">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}