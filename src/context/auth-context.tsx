
/*
 * Aplicación: Draiton
 * Desarrollador: Diego Gómez Marín
 * Año: 2026
 * Descripción: Contexto de autenticación para la aplicación
 */

'use client';

import { createContext, useState, useEffect, useContext, ReactNode, useMemo, useRef } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot, setDoc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth as clientAuth, db, analytics } from '@/lib/firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import type { CompanySettings } from '@/lib/firebase/user-settings-actions';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useIsBrowser } from '@/hooks/useIsBrowser';

export type UserRole = 'free' | 'pro' | 'admin' | 'empresa' | 'employee';

export type VerifactiStatus = 'inactive' | 'pending_mandate' | 'active' | 'suspended';

export interface User extends FirebaseUser {
  plan?: 'free' | 'pro' | 'empresa';
  role?: UserRole;
  company?: CompanySettings;
  companyOwnerId?: string;
  extraSeats?: number;
  createdAt?: any;
  verifactiStatus?: VerifactiStatus;
  verifactiNifId?: string;
  verifactiApiKey?: string;
  verifactiMandateAcceptedAt?: any;
  verifactiMandateAcceptedBy?: string;
  verifactiMandatePdfUrl?: string;
  verifactiSuspendedAt?: any;
  verifactiSuspendedReason?: string;
  verifactiRepresentacionStatus?: 'none' | 'pending' | 'signed' | 'rejected';
  subscriptionStatus?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isPro: boolean;
  isAdmin: boolean;
  isFree: boolean;
  isEmpresa: boolean;
  isEmployee: boolean;
  effectiveRole: UserRole | undefined;
  setSimulatedRole: (role: UserRole | null) => void;
  logout: () => Promise<void>;
}

import { signOut } from 'firebase/auth';

export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isPro: false,
  isAdmin: false,
  isFree: true,
  isEmpresa: false,
  isEmployee: false,
  effectiveRole: 'free',
  setSimulatedRole: () => { },
  logout: async () => { },
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulatedRole, setSimulatedRole] = useState<UserRole | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const isBrowser = useIsBrowser();

  const logout = async () => {
    try {
      // Limpiar listener de Firestore antes de cerrar sesión
      if (unsubscribeDocRef.current) {
        unsubscribeDocRef.current();
        unsubscribeDocRef.current = null;
      }

      // Cerrar sesión en Firebase
      await signOut(clientAuth);

      // Limpiar estado local
      setUser(null);
      setSimulatedRole(null);
      setLoading(false);

      // Usar window.location para forzar recarga completa de la página
      window.location.href = '/';
    } catch (error) {
      console.error("Error during logout:", error);
      // Asegurar limpieza incluso si hay error
      setUser(null);
      setSimulatedRole(null);
      setLoading(false);
      window.location.href = '/';
    }
  };

  // Ref para almacenar la función de desuscripción del documento de usuario
  // Esto es necesario porque onAuthStateChanged no maneja la limpieza retornada por su callback
  const unsubscribeDocRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (analytics) {
      console.log('Firebase Analytics initialized');
    }
  }, []);

  useEffect(() => {
    if (!clientAuth) {
      setUser(null);
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(clientAuth, async (firebaseUser) => {
      // 1. Limpiar listener anterior si existe (evita fugas y errores de permisos al salir)
      if (unsubscribeDocRef.current) {
        unsubscribeDocRef.current();
        unsubscribeDocRef.current = null;
      }

      // 2. Si no hay usuario (es decir, se ha cerrado sesión)
      if (!firebaseUser) {
        setUser(null);
        setSimulatedRole(null);
        setLoading(false);
        return;
      }

      const userDocRef = doc(db, 'users', firebaseUser.uid);

      const freshProviderData = firebaseUser.providerData.map(p => ({
        providerId: p.providerId,
        uid: p.uid,
        displayName: p.displayName,
        email: p.email,
        photoURL: p.photoURL,
      }));

      try {
        const userDoc = await getDoc(userDocRef);
        if (!userDoc.exists()) {
          await setDoc(userDocRef, {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName,
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
            role: 'free',
            createdAt: serverTimestamp(),
            providerData: freshProviderData,
          });
        } else {
          await updateDoc(userDocRef, { providerData: freshProviderData });
        }
      } catch (error) {
        // Ignorar errores de permisos si ocurren justo al salir
        console.error("Error syncing user profile:", error);
      }

      // 3. Crear nuevo listener
      const unsubscribeDoc = onSnapshot(userDocRef, (docSnap) => {
        const userData = docSnap.data();
        const fullUser = firebaseUser as User;

        if (userData) {
          const { uid, email, displayName, photoURL, providerData, ...customData } = userData;
          Object.assign(fullUser, customData);
        }

        setUser(fullUser);
        setLoading(false);
      }, (error) => {
        console.error("Error fetching user data from Firestore:", error);
        // Si falla por permisos (ej. logout en medio), no colapsar
        setUser(firebaseUser);
        setLoading(false);
      });

      // Guardar referencia para limpiar después
      unsubscribeDocRef.current = unsubscribeDoc;

    }, (error) => {
      console.error("Error with onIdTokenChanged:", error);
      setUser(null);
      setLoading(false);
    });

    return () => {
      unsubscribe();
      if (unsubscribeDocRef.current) {
        unsubscribeDocRef.current();
      }
    };
  }, []);

  const effectiveRole = simulatedRole ?? user?.role;

  const roles = useMemo(() => {
    const isAdmin = effectiveRole === 'admin';
    const isEmpresa = effectiveRole === 'empresa';
    const isPro = effectiveRole === 'pro' || isAdmin || isEmpresa;
    const isEmployee = effectiveRole === 'employee';
    const isFree = !isPro && !isAdmin && !isEmpresa && !isEmployee;
    return { isPro, isAdmin, isFree, isEmpresa, isEmployee };
  }, [effectiveRole]);

  useEffect(() => {
    if (loading || !isBrowser) return;

    const currentPath = window.location.pathname;
    const isAuthPage = currentPath === '/login' || currentPath === '/register';
    const isProtected = currentPath.startsWith('/dashboard') || currentPath.startsWith('/admin') || currentPath.startsWith('/portal-empleado');

    // Si el usuario no está autenticado y está en una ruta protegida, redirigir a login
    if (!user && isProtected && !currentPath.startsWith('/portal-empleado')) {
      // Para rutas específicas de dashboard/admin, redirigir a la raíz
      if (currentPath.startsWith('/dashboard') || currentPath.startsWith('/admin')) {
        router.push('/');
      } else {
        // Para otras rutas protegidas, redirigir a login
        router.push('/login');
      }
    }
    // Si el usuario está autenticado y está en una página de autenticación, redirigir al dashboard
    else if (user && isAuthPage) {
      if (roles.isEmployee) {
        // Los empleados deben ir a su portal específico o a proyectos si no tienen portal asignado
        // Buscar si el empleado tiene un portal asignado
        router.push('/dashboard/proyectos');
      } else {
        router.push('/dashboard');
      }
    }
  }, [user, loading, isBrowser, router, roles.isEmployee]);

  // Si está cargando y no hay usuario en rutas protegidas, mostrar loader
  if (loading && !user && isBrowser && (window.location.pathname.startsWith('/dashboard') || window.location.pathname.startsWith('/admin'))) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Si no hay usuario y estamos en rutas protegidas, no renderizar children
  if (!loading && !user && isBrowser && (window.location.pathname.startsWith('/dashboard') || window.location.pathname.startsWith('/admin'))) {
    // Mostrar loader mientras se redirige (la redirección se maneja en el efecto)
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Si el usuario está autenticado pero no tiene datos completos aún, mostrar loader
  if (!loading && user && !user.role && isBrowser && (window.location.pathname.startsWith('/dashboard') || window.location.pathname.startsWith('/admin'))) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Solución definitiva para evitar problemas de hidratación:
  // Si estamos en el cliente y aún no se ha completado la sincronización inicial,
  // mostramos un loader universal para evitar discrepancias
  if (isBrowser && loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Estrategia definitiva para evitar problemas de hidratación:
  // Renderizamos un loader universal mientras se resuelve el estado de autenticación
  // tanto en cliente como en servidor para garantizar consistencia
  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, ...roles, effectiveRole, setSimulatedRole, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook para usar el contexto de autenticación
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
