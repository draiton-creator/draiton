
'use client';

import { useContext, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AuthContext } from '@/context/auth-context';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from '@/components/ui/sidebar';
import Image from 'next/image';
import { UserAvatar } from '@/components/ui/user-avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal,
} from '@/components/ui/dropdown-menu';
import {
  Settings,
  LogOut,
  UserCog,
  Home,
  Wallet,
  Blocks,
  FlaskConical,
  Network,
  User,
  BookOpen,
  MessageSquare,
  Bell,
  CheckCircle,
  Cookie,
  LifeBuoy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { signOut } from 'firebase/auth';
import { auth, db } from '@/lib/firebase/config';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useIsMobile } from '@/hooks/use-mobile';
import { MobileNav } from '@/components/ui/mobile-nav';
import { MobileHeader } from '@/components/ui/mobile-header';
import { cn } from '@/lib/utils';
import { TourProvider, useTour } from '@/context/tour-context';
import { TourSpotlight } from '@/components/tour/tour-spotlight';
import { tourStepsBase, tourStepsPro, tourStepsFree, tourStepsAdmin } from '@/components/tour/tour-steps';
import { collection, query, where, onSnapshot, updateDoc, doc, Timestamp, orderBy, limit } from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import Script from 'next/script';
import { PendingInvitationBanner } from '@/components/ui/pending-invitation-banner';
import Head from 'next/head';


type Notification = {
    id: string;
    senderName: string;
    message: string;
    link: string;
    isRead: boolean;
    createdAt: Date;
}

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, isPro, isEmpresa, isEmployee, isFree } = useContext(AuthContext);
  const pathname = usePathname();
  const router = useRouter();
  const isMobile = useIsMobile();
  const { startTour } = useTour();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [ticketUpdates, setTicketUpdates] = useState<number>(0);

  useEffect(() => {
    if (!user) return;

    const q = query(
        collection(db, 'notifications'),
        where('recipientId', '==', user.uid),
        orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const notifs = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: (doc.data().createdAt as Timestamp).toDate()
        } as Notification));
        setNotifications(notifs);
    });

    return () => unsubscribe();
  }, [user]);

  // Track support ticket updates
  useEffect(() => {
    if (!user) return;

    // Query for support tickets where the user is the owner and there are recent updates
    // We consider a ticket as having updates if it was modified recently and the user hasn't viewed it since
    const q = query(
      collection(db, 'supportTickets'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let updatesCount = 0;

      snapshot.forEach((doc) => {
        const ticketData = doc.data();

        // Count tickets that have been updated after the user last viewed them
        // For now, we'll count any ticket that has responses from admin/other users
        if (ticketData.responses && Array.isArray(ticketData.responses)) {
          // Find responses that are from admin or support staff (not from the current user)
          const adminResponses = ticketData.responses.filter(
            (response: any) => response.senderId !== user.uid &&
                             (response.senderRole === 'admin' || response.senderRole === 'support')
          );

          // If there are admin responses, increment the counter
          if (adminResponses.length > 0) {
            updatesCount++;
          }
        }
      });

      setTicketUpdates(updatesCount);
    });

    return () => unsubscribe();
  }, [user]);

  const unreadNotificationsCount = notifications.filter(n => !n.isRead).length;
  
  const { logout } = useContext(AuthContext);

  const handleLogout = async () => {
    await logout();
  };

  const handleStartTour = () => {
    let steps = [...tourStepsBase];
    if (isAdmin) {
      steps = [...steps, ...tourStepsPro, ...tourStepsAdmin];
    } else if (isEmpresa || isPro) {
      steps = [...steps, ...tourStepsPro];
    } else if (isFree) {
        steps = [...steps, ...tourStepsFree]
    }
    startTour(steps);
  };
  
   const handleNotificationClick = async (notification: Notification) => {
    if (!notification.isRead) {
        const notifRef = doc(db, 'notifications', notification.id);
        await updateDoc(notifRef, { isRead: true });
    }
    router.push(notification.link);
  };

  const isActive = (href: string) => {
    return pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
  };

  const getPageTitle = () => {
    if (isEmployee) {
      if (isActive('/dashboard/finanzas')) return 'Mis Nóminas';
      if (isActive('/dashboard/proyectos')) return 'Operaciones';
      if (isActive('/dashboard/configuracion')) return 'Configuración';
      return 'Escritorio';
    }
    if (isActive('/dashboard/finanzas')) return 'Finanzas';
    if (isActive('/dashboard/proyectos')) return 'Operaciones';
    if (isActive('/dashboard/asistente-ia')) return 'Asistente IA';
    if (isActive('/dashboard/gestor-ia')) return 'Herramientas IA';
    if (isActive('/dashboard/conexiones')) return 'Conexiones';
    if (isActive('/dashboard/configuracion') || isActive('/dashboard/mi-perfil')) return 'Configuración';
    if (isActive('/admin/dashboard')) return 'Administración';
    return 'Escritorio';
  }
  
  const getRoleDisplayName = (role: string | undefined) => {
    switch (role) {
      case 'free':
        return 'Gratis';
      case 'pro':
        return 'Autónomo';
      case 'empresa':
        return 'Empresa';
      case 'admin':
        return 'Admin';
      case 'employee':
          return 'Empleado';
      default:
        return 'Usuario';
    }
  }

  if (isMobile) {
    return (
      <div className="flex flex-col h-screen">
          {user && <MobileHeader title={getPageTitle()} />}
          <main className="flex-1 overflow-y-auto bg-background p-4">
              {children}
          </main>
          <MobileNav />
          <TourSpotlight />
      </div>
    );
  }

  return (
    <>
      <SidebarProvider>
        <Sidebar>
          <SidebarHeader className="p-4 flex justify-center">
              <Link href="/dashboard" className="flex items-center gap-2" id="tour-logo">
                  <Image src="https://firebasestorage.googleapis.com/v0/b/emprende-total.firebasestorage.app/o/logo1.jpg?alt=media&token=a1592962-ac39-48cb-8cc1-55d21909329e" alt="Draiton Logo" width={110} height={40} className="h-8 w-auto"/>
              </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu>
              <SidebarMenuItem id="tour-escritorio">
                <Link href="/dashboard">
                  <SidebarMenuButton isActive={pathname === '/dashboard'} tooltip="Escritorio">
                    <Home />
                    <span>Escritorio</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
              <SidebarMenuItem id="tour-finanzas">
                <Link href="/dashboard/finanzas">
                  <SidebarMenuButton isActive={isActive('/dashboard/finanzas')} tooltip="Finanzas">
                    <Wallet />
                    <span>Finanzas</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
              <SidebarMenuItem id="tour-operaciones">
                <Link href="/dashboard/proyectos">
                  <SidebarMenuButton isActive={isActive('/dashboard/proyectos')} tooltip="Operaciones">
                    <Blocks />
                    <span>Operaciones</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>

              {!isEmployee && (
                  <SidebarMenuItem id="tour-ia">
                      <Link href="/dashboard/gestor-ia">
                          <SidebarMenuButton isActive={isActive('/dashboard/gestor-ia')} tooltip="Herramientas IA">
                          <FlaskConical />
                          <span>Herramientas IA</span>
                          </SidebarMenuButton>
                      </Link>
                  </SidebarMenuItem>
              )}

              {!isEmployee && (
                  <SidebarMenuItem>
                      <Link href="/dashboard/conexiones">
                          <SidebarMenuButton isActive={isActive('/dashboard/conexiones')} tooltip="Conexiones">
                          <Network />
                          <span>Conexiones</span>
                          </SidebarMenuButton>
                      </Link>
                  </SidebarMenuItem>
              )}
              
              <SidebarMenuItem>
                <Link href="/dashboard/configuracion">
                  <SidebarMenuButton isActive={isActive('/dashboard/configuracion')} tooltip="Configuración">
                    <Settings />
                    <span>Configuración</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>

              {!isMobile && (
              <SidebarMenuItem>
                <Link href="/dashboard/extensiones">
                  <SidebarMenuButton isActive={isActive('/dashboard/extensiones')} tooltip="Extensiones">
                    <Blocks />
                    <span>Extensiones</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
              )}

              <SidebarMenuItem>
                <Link href="/soporte">
                  <SidebarMenuButton isActive={pathname === '/soporte'} tooltip="Soporte">
                    <LifeBuoy />
                    <span>Soporte</span>
                    {ticketUpdates > 0 && (
                      <div className="ml-auto">
                        <div className="h-2 w-2 rounded-full bg-red-500"></div>
                      </div>
                    )}
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>

              {isAdmin && (
                <>
                  <SidebarMenuItem id="tour-admin">
                      <Link href="/admin/dashboard">
                      <SidebarMenuButton isActive={isActive('/admin/dashboard')} tooltip="Admin Panel">
                          <UserCog />
                          <span>Administración</span>
                      </SidebarMenuButton>
                      </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                      <Link href="/admin/dashboard/extensions">
                      <SidebarMenuButton isActive={isActive('/admin/dashboard/extensions')} tooltip="Gestionar Extensiones">
                          <Blocks />
                          <span>G. Extensiones</span>
                      </SidebarMenuButton>
                      </Link>
                  </SidebarMenuItem>
                </>
              )}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter className='p-4 space-y-4'>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Configuración de Cookies">
                <Cookie />
                <span>Cookies</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {isFree && (
              <div id="tour-upgrade" className='p-4 bg-secondary rounded-lg text-center'>
                <p className='font-bold'>Upgrade a Pro</p>
                <p className='text-sm text-muted-foreground mt-1 mb-3'>Desbloquea todo el potencial de la IA para tu negocio.</p>
                <Button asChild size="sm" className="w-full">
                  <Link href="/dashboard/configuracion?tab=suscripcion">Ver Planes</Link>
                </Button>
              </div>
            )}
          </SidebarFooter>
        </Sidebar>
        <div className="flex-1 flex flex-col">
          <PendingInvitationBanner />
          <header className="flex h-20 items-center justify-between border-b bg-background px-4 lg:px-8">
              <div className="text-xl font-semibold">
                {getPageTitle()}
              </div>
              <div className="flex-1 flex justify-end items-center gap-4">
                  <div className="relative w-full max-w-sm">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="Buscar proyectos, facturas..." className="pl-10 bg-muted border-muted focus:bg-background" />
                  </div>
                  {user?.role === 'pro' && <Badge variant="outline" className='border-yellow-400 bg-yellow-400/10 text-yellow-500 dark:border-yellow-400 dark:text-yellow-400'>PRO</Badge>}
                  {user?.role === 'empresa' && <Badge variant="outline" className={cn('border-purple-400 bg-purple-400/10 text-purple-500 dark:border-purple-400 dark:text-purple-400')}>EMPRESA</Badge>}

                  <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="relative">
                              <Bell className="h-5 w-5"/>
                              {unreadNotificationsCount > 0 && (
                                  <span className="absolute top-0 right-0 block h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-background" />
                              )}
                          </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-80" align="end">
                          <DropdownMenuLabel>Notificaciones</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          {notifications.length === 0 ? (
                              <div className="px-2 py-1.5 text-sm text-muted-foreground">No tienes notificaciones</div>
                          ) : (
                              notifications.map(notif => (
                                  <DropdownMenuItem key={notif.id} onSelect={() => handleNotificationClick(notif)} className={cn("flex items-start gap-3 cursor-pointer", !notif.isRead && "font-semibold")}>
                                      {!notif.isRead && <span className="block h-2 w-2 mt-1.5 rounded-full bg-primary flex-shrink-0" />}
                                      <div className={cn(notif.isRead && "pl-5")}>
                                          <p>{notif.senderName} {notif.message}</p>
                                          <p className="text-xs text-muted-foreground font-normal">{formatDistanceToNow(notif.createdAt, { addSuffix: true, locale: es })}</p>
                                      </div>
                                  </DropdownMenuItem>
                              ))
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="justify-center text-xs text-muted-foreground">Marcar todas como leídas</DropdownMenuItem>
                      </DropdownMenuContent>
                  </DropdownMenu>

                  <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <div id="tour-perfil" className='flex items-center gap-3 cursor-pointer'>
                          {user && <UserAvatar user={user} />}
                          <div className="hidden md:flex flex-col items-start">
                            <span className="font-semibold text-sm">{user?.displayName || 'Usuario'}</span>
                            <span className="text-xs text-muted-foreground">{getRoleDisplayName(user?.role)}</span>
                          </div>
                        </div>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56 mt-2" align="end" forceMount>
                          <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <Link href="/dashboard">
                              <DropdownMenuItem>
                              <Home className="mr-2 h-4 w-4" />
                              <span>Escritorio</span>
                              </DropdownMenuItem>
                          </Link>
                          <Link href="/dashboard/configuracion">
                              <DropdownMenuItem>
                              <Settings className="mr-2 h-4 w-4" />
                              <span>Configuración</span>
                              </DropdownMenuItem>
                          </Link>
                          {isAdmin && (
                            <Link href="/admin/dashboard">
                              <DropdownMenuItem>
                                <UserCog className="mr-2 h-4 w-4" />
                                <span>Admin</span>
                              </DropdownMenuItem>
                            </Link>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={handleStartTour}>
                              <BookOpen className="mr-2 h-4 w-4" />
                              <span>Iniciar Tour</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={handleLogout}>
                              <LogOut className="mr-2 h-4 w-4" />
                              <span>Cerrar sesión</span>
                          </DropdownMenuItem>
                      </DropdownMenuContent>
                  </DropdownMenu>
              </div>
          </header>
          <main className="flex-1 p-4 sm:p-6 lg:p-8 bg-muted/50 overflow-y-auto">
            {children}
          </main>
        </div>
        <TourSpotlight />
      </SidebarProvider>
    </>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TourProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </TourProvider>
  )
}
