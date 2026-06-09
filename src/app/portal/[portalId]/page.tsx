
'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { type Project, type ProjectStatus } from '@/app/dashboard/proyectos/page';
import { type Task } from '@/app/dashboard/tareas/types';
import { type Document } from '@/app/dashboard/documentos/page';
import Image from 'next/image';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Loader2, FileText, CheckCircle, Clock, Calendar,
  User, Briefcase, Euro, ArrowUpRight, ShieldCheck,
  LayoutDashboard, CreditCard, ChevronRight
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';

const getStatusBadgeClass = (status: ProjectStatus) => {
  switch (status) {
    case 'En Progreso': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'Planificación': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'Completado': return 'bg-green-100 text-green-800 border-green-200';
    case 'En Espera': return 'bg-gray-100 text-gray-800 border-gray-200';
    case 'Cancelado': return 'bg-red-100 text-red-800 border-red-200';
    default: return 'bg-secondary text-secondary-foreground';
  }
};

const getDocumentStatusBadgeClass = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'pagado': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
    case 'pendiente':
    case 'enviado':
      return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
    case 'vencido':
      return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
    default: return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
  }
};


export default function ClientPortalPage() {
  const params = useParams();
  const portalId = params?.portalId as string;
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [invoices, setInvoices] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!portalId) {
      setError('ID de portal no válido.');
      setLoading(false);
      return;
    }

    const projectsQuery = query(collection(db, 'projects'), where('clientPortalId', '==', portalId));

    const unsubscribe = onSnapshot(projectsQuery, (querySnapshot) => {
      if (querySnapshot.empty) {
        setError('No se encontró ningún proyecto para este portal o no está activado.');
        setLoading(false);
        return;
      }

      const projectDoc = querySnapshot.docs[0];
      const projectData = projectDoc.data() as Project;

      if (!projectData.clientPortalActive) {
        setError('El portal para este proyecto no está activo.');
        setLoading(false);
        return;
      }

      setProject({
        ...projectData,
        id: projectDoc.id,
        startDate: projectData.startDate ? (projectData.startDate as any).toDate() : null,
        endDate: projectData.endDate ? (projectData.endDate as any).toDate() : null,
      });

      // Fetch tasks and invoices for this project
      const tasksQuery = query(collection(db, 'tasks'), where('projectId', '==', projectDoc.id));
      const invoicesQuery = query(collection(db, 'invoices'), where('projectId', '==', projectDoc.id));

      onSnapshot(tasksQuery, (tasksSnapshot) => {
        setTasks(tasksSnapshot.docs.map(doc => doc.data() as Task));
      });

      onSnapshot(invoicesQuery, (invoicesSnapshot) => {
        setInvoices(invoicesSnapshot.docs.map(doc => ({ ...doc.data(), fechaEmision: (doc.data().fechaEmision as any).toDate() }) as Document));
      });

      setLoading(false);
    }, (err) => {
      console.error(err);
      setError('Error al cargar los datos del proyecto.');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [portalId]);


  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-2">Cargando portal...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center text-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-destructive">Acceso Restringido</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!project) return null;

  const completedTasks = tasks.filter(t => t.isCompleted).length;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 selection:bg-indigo-500/30 overflow-x-hidden relative">
      {/* Fondo Decorativo de Lujo */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full animate-pulse-slow"></div>
        <div className="absolute bottom-[-5%] right-[-5%] w-[35%] h-[35%] bg-blue-600/10 blur-[100px] rounded-full"></div>
        <div className="absolute top-[20%] right-[10%] w-[20%] h-[20%] bg-purple-600/5 blur-[80px] rounded-full animate-pulse-slow"></div>
      </div>

      {/* Cabecera Flotante Premium */}
      <header className="sticky top-0 z-50 backdrop-blur-xl border-b border-white/5 bg-slate-950/30">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4 group">
            <div className="h-10 w-10 bg-white rounded-xl flex items-center justify-center shadow-lg shadow-white/5 group-hover:scale-110 transition-transform">
              <Image src="https://firebasestorage.googleapis.com/v0/b/emprende-total.firebasestorage.app/o/logo1.jpg?alt=media&token=a1592962-ac39-48cb-8cc1-55d21909329e" alt="Logo" width={110} height={40} className="h-6 w-auto opacity-90" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-white uppercase">Client<span className="text-indigo-500">Portal</span></h1>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Powered by Draiton</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-6">
            <div className="flex flex-col items-end">
              <p className="text-[10px] font-black uppercase tracking-tighter text-slate-500">Experiencia del Cliente</p>
              <p className="text-sm font-bold text-white">{project.client}</p>
            </div>
            <div className="h-10 w-[1px] bg-white/10 mx-2"></div>
            <Badge className="bg-indigo-600/10 text-indigo-400 border-indigo-500/20 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
              <ShieldCheck className="h-3 w-3 mr-1.5" /> Sesión Segura
            </Badge>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 relative z-10">
        <div className="space-y-12">
          {/* Hero Card de Proyecto */}
          <div className="relative">
            <div className="absolute inset-0 bg-indigo-600/20 blur-3xl -z-10 opacity-30"></div>
            <Card className="border-none bg-white/[0.03] backdrop-blur-2xl shadow-2xl rounded-[2.5rem] overflow-hidden">
              <CardHeader className="p-10 pb-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse"></div>
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">Estado de Operación</span>
                    </div>
                    <CardTitle className="text-4xl md:text-5xl font-black text-white tracking-tighter leading-none">
                      {project.name}
                    </CardTitle>
                    <p className="text-slate-400 text-lg font-medium max-w-2xl">
                      Monitoriza el despliegue de tu proyecto en tiempo real con transparencia absoluta.
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-3">
                    <Badge className={cn("px-6 py-2 rounded-2xl text-[12px] font-black uppercase tracking-widest shadow-xl", getStatusBadgeClass(project.status))}>
                      {project.status}
                    </Badge>
                    <div className="flex items-center gap-2 text-slate-500">
                      <Clock className="h-4 w-4" />
                      <span className="text-xs font-bold font-mono">Última sync: {format(new Date(), 'HH:mm')}</span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-10 pt-0">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-end">
                  <div className="md:col-span-8 space-y-6">
                    <div className="space-y-3">
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Despliegue General</p>
                          <h4 className="text-3xl font-black text-white tracking-tighter">{project.progress || 0}%</h4>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Hitos Completados</p>
                          <p className="text-sm font-bold text-slate-300">{completedTasks} de {tasks.length}</p>
                        </div>
                      </div>
                      <div className="h-4 bg-slate-800/50 rounded-full overflow-hidden p-1 border border-white/5">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-600 via-blue-500 to-indigo-400 rounded-full transition-all duration-1000 ease-out shadow-[0_0_20px_rgba(79,70,229,0.5)]"
                          style={{ width: `${project.progress || 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-4 border-t border-white/5">
                      {[
                        { label: 'Responsable', val: 'Draiton Team', icon: User },
                        { label: 'Lanzamiento', val: project.startDate ? format(project.startDate, 'dd MMM', { locale: es }) : 'N/D', icon: Calendar },
                        { label: 'Entrega Est.', val: project.endDate ? format(project.endDate, 'dd MMM', { locale: es }) : 'N/D', icon: ArrowUpRight },
                        { label: 'Volumen', val: project.budget ? `${project.budget.toLocaleString('es-ES')}€` : 'N/D', icon: Euro },
                      ].map((item, i) => (
                        <div key={i} className="space-y-1">
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <item.icon className="h-3 w-3" />
                            <span className="text-[9px] font-black uppercase tracking-widest">{item.label}</span>
                          </div>
                          <p className="text-sm font-bold text-slate-200">{item.val}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="md:col-span-4">
                    <div className="bg-indigo-600/10 border border-indigo-500/20 rounded-3xl p-6 flex items-center justify-between group hover:bg-indigo-600/20 transition-all cursor-pointer shadow-lg shadow-indigo-600/5">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-1">Próxima Factura</p>
                        <p className="text-lg font-black text-white">Pendiente</p>
                      </div>
                      <div className="h-10 w-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white group-hover:rotate-12 transition-transform shadow-xl shadow-indigo-600/20">
                        <CreditCard className="h-5 w-5" />
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Secciones de Información Estilo Glass */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center justify-between px-4">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 bg-emerald-500/10 rounded-lg flex items-center justify-center">
                    <LayoutDashboard className="h-4 w-4 text-emerald-500" />
                  </div>
                  <h3 className="text-xl font-black tracking-tight text-white uppercase">Roadmap del Proyecto</h3>
                </div>
                <Badge className="bg-white/5 text-slate-400 border-none px-3 font-mono">{tasks.length} Tareas</Badge>
              </div>
              <Card className="border-none bg-white/[0.02] backdrop-blur-sm shadow-xl rounded-[2rem] overflow-hidden">
                <CardContent className="p-8">
                  <ul className="space-y-4">
                    {tasks.map(task => (
                      <li key={task.id} className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 transition-all group">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "h-10 w-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110",
                            task.isCompleted ? "bg-emerald-500/10 text-emerald-500" : "bg-slate-500/10 text-slate-500"
                          )}>
                            {task.isCompleted ? <CheckCircle className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                          </div>
                          <div>
                            <p className={cn(
                              "font-bold text-sm tracking-tight transition-colors",
                              task.isCompleted ? 'text-slate-500' : 'text-slate-200'
                            )}>{task.title}</p>
                            <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">{task.isCompleted ? 'Finalizada' : 'En producción'}</p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-700 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                      </li>
                    ))}
                    {tasks.length === 0 && (
                      <div className="text-center py-10 space-y-4">
                        <Briefcase className="h-12 w-12 text-slate-800 mx-auto" />
                        <p className="text-slate-500 text-sm font-medium">No se han definido hitos públicos para este proyecto.</p>
                      </div>
                    )}
                  </ul>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="flex items-center justify-between px-4">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 bg-indigo-500/10 rounded-lg flex items-center justify-center">
                    <FileText className="h-4 w-4 text-indigo-500" />
                  </div>
                  <h3 className="text-xl font-black tracking-tight text-white uppercase">Estado Administrativo</h3>
                </div>
              </div>
              <Card className="border-none bg-white/[0.02] backdrop-blur-sm shadow-xl rounded-[2.5rem] overflow-hidden">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader className="bg-white/[0.02]">
                      <TableRow className="border-white/5 hover:bg-transparent">
                        <TableHead className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-8 h-14">Número</TableHead>
                        <TableHead className="text-[10px] font-black text-slate-500 uppercase tracking-widest h-14">Fecha</TableHead>
                        <TableHead className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-right px-8 h-14">Importe</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoices.map(invoice => (
                        <TableRow key={invoice.id} className="border-white/5 hover:bg-white/[0.03] transition-colors group cursor-default">
                          <TableCell className="px-8 py-5">
                            <p className="text-sm font-bold text-white tracking-tight">{invoice.numero}</p>
                            <Badge variant="outline" className={cn("mt-1.5 px-2 py-0 h-5 text-[8px] font-black uppercase tracking-[0.1em]", getDocumentStatusBadgeClass(invoice.estado))}>
                              {invoice.estado}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <p className="text-xs font-bold text-slate-400 font-mono italic">{format(invoice.fechaEmision, 'dd/MM/yy')}</p>
                          </TableCell>
                          <TableCell className="text-right px-8">
                            <p className="text-lg font-black text-white tracking-tighter group-hover:text-indigo-400 transition-colors">{invoice.importe.toFixed(2)}€</p>
                          </TableCell>
                        </TableRow>
                      ))}
                      {invoices.length === 0 && (
                        <TableRow className="border-none hover:bg-transparent">
                          <TableCell colSpan={3} className="text-center py-20">
                            <div className="flex flex-col items-center gap-3 opacity-30">
                              <FileText className="h-10 w-10 text-slate-400" />
                              <p className="text-sm font-medium text-slate-400 italic">No hay registros administrativos.</p>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
