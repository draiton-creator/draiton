
/*
 * Aplicación: Draiton
 * Desarrollador: Diego Gómez Marín
 * Año: 2026
 * Descripción: Componente principal de la sección de finanzas
 */

'use client';

import { useContext, useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Coins, Receipt, Users, Clock, CalendarOff } from 'lucide-react';
import { DocumentosContent } from '../documentos/documentos-content';
import { GastosContent } from '../gastos/gastos-content';
import { ImpuestosTab } from './impuestos-tab';
import { AuthContext } from '@/context/auth-context';
import { cn } from '@/lib/utils';
import { EmployeePayslipList } from './empleados/employee-payslip-list';
import { FichajesTab } from './empleados/fichajes-tab';
import { NominasTab } from './nominas-tab';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AusenciasTab } from './empleados/ausencias-tab';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { FichajeChangeRequestModal } from '@/components/modals/fichaje-change-request-modal';

export default function FinanzasPage() {
  const { user, isEmpresa, isEmployee, isAdmin } = useContext(AuthContext);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Obtener el valor de los parámetros de búsqueda
  const tabParam = searchParams.get('tab');
  const subtabParam = searchParams.get('subtab');
  const fichajeIdParam = searchParams.get('fichajeId');

  // Determinar el tab por defecto basado en los parámetros
  const defaultTab = tabParam && ['documentos', 'gastos', 'impuestos', 'empleados'].includes(tabParam)
    ? tabParam
    : 'documentos';

  // Determinar el subtab por defecto basado en los parámetros
  const defaultSubTab = subtabParam && ['nominas', 'fichajes', 'ausencias'].includes(subtabParam)
    ? subtabParam
    : 'nominas';

  const [currentTab, setCurrentTab] = useState(defaultTab);
  const [currentSubTab, setCurrentSubTab] = useState(defaultSubTab);

  // Sincronizar estados con la URL cuando cambien los parámetros
  useEffect(() => {
    if (tabParam && ['documentos', 'gastos', 'impuestos', 'empleados'].includes(tabParam)) {
      setCurrentTab(tabParam);
    }
    if (subtabParam && ['nominas', 'fichajes', 'ausencias'].includes(subtabParam)) {
      setCurrentSubTab(subtabParam);
    }
  }, [tabParam, subtabParam]);

  const [showFichajeModal, setShowFichajeModal] = useState(false);
  const [selectedFichajeId, setSelectedFichajeId] = useState<string | null>(null);

  // Manejar el parámetro de fichajeId para abrir el modal
  useEffect(() => {
    if ((isEmpresa || isAdmin) && fichajeIdParam) {
      setSelectedFichajeId(fichajeIdParam);
      setShowFichajeModal(true);
    }
  }, [fichajeIdParam, isEmpresa, isAdmin]);

  const handleCloseFichajeModal = () => {
    setShowFichajeModal(false);
    setSelectedFichajeId(null);
    // Limpiar el parámetro de la URL manteniendo los tabs actuales
    const params = new URLSearchParams(searchParams.toString());
    params.delete('fichajeId');
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleTabChange = (value: string) => {
    setCurrentTab(value);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', value);
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleSubTabChange = (value: string) => {
    setCurrentSubTab(value);
    const params = new URLSearchParams(searchParams.toString());
    params.set('subtab', value);
    router.replace(`${pathname}?${params.toString()}`);
  };

  if (isEmployee) {
    // This view is for employees, showing only their payslips.
    // The main entry for employee clocking-in is under 'Operaciones'.
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Mis Nóminas</h1>
          <p className="text-muted-foreground">Consulta tu historial de nóminas recibidas.</p>
        </div>
        {user && <EmployeePayslipList employee={{ id: user.uid, name: user.displayName || 'Empleado', ...user } as any} />}
      </div>
    );
  }

  // Vista para dueños de empresa, pro y admin
  return (
    <>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Gestión Financiera</h1>
          <p className="text-muted-foreground">Controla tus facturas, gastos, impuestos y empleados en un solo lugar.</p>
        </div>

        <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className={cn("grid w-full", isEmpresa ? "grid-cols-4" : "grid-cols-3")}>
            <TabsTrigger value="documentos"><FileText className="mr-2 h-4 w-4" />Documentos</TabsTrigger>
            <TabsTrigger value="gastos"><Receipt className="mr-2 h-4 w-4" />Gastos</TabsTrigger>
            <TabsTrigger value="impuestos"><Coins className="mr-2 h-4 w-4" />Impuestos</TabsTrigger>
            {isEmpresa && <TabsTrigger value="empleados"><Users className="mr-2 h-4 w-4" />Empleados</TabsTrigger>}
          </TabsList>
          <TabsContent value="documentos" className="mt-6">
            <DocumentosContent />
          </TabsContent>
          <TabsContent value="gastos" className="mt-6">
            <GastosContent />
          </TabsContent>
          <TabsContent value="impuestos" className="mt-6">
            <ImpuestosTab />
          </TabsContent>
          {isEmpresa && (
            <TabsContent value="empleados" className="mt-6">
              <Tabs value={currentSubTab} onValueChange={handleSubTabChange} className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="nominas"><Users className="mr-2 h-4 w-4" />Nóminas</TabsTrigger>
                  <TabsTrigger value="fichajes"><Clock className="mr-2 h-4 w-4" />Fichajes</TabsTrigger>
                  <TabsTrigger value="ausencias"><CalendarOff className="mr-2 h-4 w-4" />Ausencias</TabsTrigger>
                </TabsList>
                <TabsContent value="nominas" className="mt-6">
                  <NominasTab />
                </TabsContent>
                <TabsContent value="fichajes" className="mt-6">
                  <FichajesTab />
                </TabsContent>
                <TabsContent value="ausencias" className="mt-6">
                  <AusenciasTab />
                </TabsContent>
              </Tabs>
            </TabsContent>
          )}
        </Tabs>
      </div>

      {(isEmpresa || isAdmin) && selectedFichajeId && (
        <FichajeChangeRequestModal
          isOpen={showFichajeModal}
          onClose={handleCloseFichajeModal}
          fichajeId={selectedFichajeId}
        />
      )}
    </>
  );
}
