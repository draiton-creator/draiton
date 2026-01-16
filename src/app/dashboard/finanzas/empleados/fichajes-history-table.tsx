'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isToday } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Fichaje, Employee } from './types';
import { Button } from '@/components/ui/button';
import {
  Download,
  Calendar as CalendarIcon,
  Eye,
  FilterX,
  ChevronLeft,
  ChevronRight,
  User,
  History,
  Clock,
  Coffee,
  LogIn,
  LogOut,
  MapPin
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import type { DateRange } from 'react-day-picker';
import { ViewFichajeModal } from '../../proyectos/view-fichaje-modal';
import { EditFichajeModal } from './edit-fichaje-modal';
import { Edit } from 'lucide-react'; // Ensure Edit icon is imported if not already

interface FichajesHistoryTableProps {
  allFichajes: Fichaje[];
  employees: Employee[];
  initialStatusFilter?: 'pending';
}

type Period = 'semana' | 'mes' | 'personalizado';

export function FichajesHistoryTable({ allFichajes, employees, initialStatusFilter }: FichajesHistoryTableProps) {
  const [period, setPeriod] = useState<Period>('semana');
  const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>(undefined);
  const [fichajeToView, setFichajeToView] = useState<Fichaje | null>(null);
  const [fichajeToEdit, setFichajeToEdit] = useState<Fichaje | null>(null);
  const [filtroEmpleado, setFiltroEmpleado] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending'>('all'); // New internal state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Effect to react to prop change
  useEffect(() => {
    if (initialStatusFilter === 'pending') {
      setStatusFilter('pending');
      setPeriod('personalizado'); // Disable standard period constraints when reviewing pending
      setCustomDateRange(undefined); // Clear date range to show ALL pending
    }
  }, [initialStatusFilter]);

  const employeeMap = useMemo(() => new Map(employees.map(e => [e.id, e])), [employees]);

  const filteredFichajes = useMemo(() => {
    if (statusFilter === 'pending') {
      return allFichajes.filter(f => f.requestStatus === 'pending');
    }

    const now = new Date();
    let startDate: Date | undefined;
    let endDate: Date | undefined;

    switch (period) {
      case 'mes':
        startDate = startOfMonth(now);
        endDate = endOfMonth(now);
        break;
      case 'personalizado':
        startDate = customDateRange?.from;
        endDate = customDateRange?.to ? new Date(new Date(customDateRange.to).setHours(23, 59, 59, 999)) : customDateRange?.from;
        break;
      case 'semana':
      default:
        startDate = startOfWeek(now, { weekStartsOn: 1 }); // Monday
        endDate = endOfWeek(now, { weekStartsOn: 1 });
        break;
    }

    return allFichajes.filter(f => {
      const byEmployee = filtroEmpleado === 'all' || f.employeeId === filtroEmpleado;
      // If filtering by specific period, check dates. If period is customized but empty (viewing all), skip date check
      const byDate = (!startDate && period === 'personalizado' && !customDateRange) ? true : (!startDate || (f.timestamp >= startDate! && (endDate ? f.timestamp <= endDate : true)));
      return byEmployee && byDate;
    });

  }, [allFichajes, period, customDateRange, filtroEmpleado, statusFilter]);

  const totalPages = Math.ceil(filteredFichajes.length / itemsPerPage);
  const paginatedFichajes = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredFichajes.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredFichajes, currentPage, itemsPerPage]);

  const resetFilters = () => {
    setFiltroEmpleado('all');
    setPeriod('semana');
    setCustomDateRange(undefined);
    setStatusFilter('all'); // Clear status filter
    setCurrentPage(1);
  };

  const getTypeStyle = (type: Fichaje['type']) => {
    switch (type) {
      case 'Entrada': return {
        color: 'text-emerald-700 bg-emerald-50 border-emerald-100',
        icon: <LogIn className="h-3 w-3 mr-1" />,
        label: 'Entrada'
      };
      case 'Salida': return {
        color: 'text-rose-700 bg-rose-50 border-rose-100',
        icon: <LogOut className="h-3 w-3 mr-1" />,
        label: 'Salida'
      };
      case 'Inicio Descanso': return {
        color: 'text-blue-700 bg-blue-50 border-blue-100',
        icon: <Coffee className="h-3 w-3 mr-1" />,
        label: 'Inic. Descanso'
      };
      case 'Fin Descanso': return {
        color: 'text-sky-700 bg-sky-50 border-sky-100',
        icon: <Clock className="h-3 w-3 mr-1" />,
        label: 'Fin Descanso'
      };
      default: return { color: '', icon: null, label: type };
    }
  }

  const handleExport = () => {
    const headers = "Fecha,Dia,Empleado,Tipo,Hora,Modalidad,Detalles Pausa,Justificacion";

    const rows = filteredFichajes.map(f => {
      const date = format(f.timestamp, 'yyyy-MM-dd');
      const day = format(f.timestamp, 'eeee', { locale: es });
      const employee = employeeMap.get(f.employeeId);
      const employeeName = employee?.name || f.employeeId;
      const type = f.type;
      const time = format(f.timestamp, 'HH:mm:ss');

      let modality = '';
      if (f.type === 'Entrada' || f.type === 'Fin Descanso') {
        modality = f.workModality || '';
      }

      let breakDetailsStr = '';
      if (f.type === 'Inicio Descanso' && f.breakDetails) {
        const details = [];
        if (f.breakDetails.isSplitShift) details.push('Jornada partida');
        if (f.breakDetails.isPersonal) details.push('Personal');
        if (f.breakDetails.isJustified) details.push('Justificada');
        breakDetailsStr = details.join(', ');
      }

      const justification = (f.type === 'Inicio Descanso' && f.breakDetails?.isJustified)
        ? f.breakDetails.justificationType || ''
        : '';

      const safeEmployeeName = `"${employeeName.replace(/"/g, '""')}"`;
      const safeBreakDetails = `"${breakDetailsStr.replace(/"/g, '""')}"`;
      const safeJustification = `"${justification.replace(/"/g, '""')}"`;

      return [date, day, safeEmployeeName, type, time, modality, safeBreakDetails, safeJustification].join(',');
    }).join('\n');

    const csvContent = `data:text/csv;charset=utf-8,${headers}\n${rows}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `historial_fichajes_${format(new Date(), 'yyyyMMdd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      {fichajeToView && (
        <ViewFichajeModal
          isOpen={!!fichajeToView}
          onClose={() => setFichajeToView(null)}
          fichaje={fichajeToView}
        />
      )}
      {fichajeToEdit && (
        <EditFichajeModal
          isOpen={!!fichajeToEdit}
          onClose={() => setFichajeToEdit(null)}
          fichaje={fichajeToEdit}
        />
      )}
      <Card className="border-none shadow-xl bg-white overflow-hidden">
        <CardHeader className="bg-gray-50/50 pb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-xl">
                <History className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold">Historial de Fichajes de la Empresa</CardTitle>
                <CardDescription>Consulta y exporta todos los registros de la plantilla con todo lujo de detalles.</CardDescription>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={handleExport}
              disabled={filteredFichajes.length === 0}
              className="rounded-full gap-2 border-primary/20 hover:bg-primary/5 hover:text-primary transition-all"
            >
              <Download className="h-4 w-4" />
              Exportar CSV
            </Button>
          </div>

          <div className="mt-6 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Empleado</label>
              <Select value={filtroEmpleado} onValueChange={setFiltroEmpleado}>
                <SelectTrigger className="rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-primary/20">
                  <SelectValue placeholder="Todos los empleados" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="all">Todos los empleados</SelectItem>
                  {employees.map(e => (
                    <SelectItem key={e.id} value={e.id}>
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-primary/40" />
                        {e.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Periodo</label>
              <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
                <SelectTrigger className="rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-primary/20">
                  <SelectValue placeholder="Seleccionar periodo" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="semana">Esta semana</SelectItem>
                  <SelectItem value="mes">Este mes</SelectItem>
                  <SelectItem value="personalizado">Personalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Rango de Fechas</label>
              <Popover>
                <PopoverTrigger asChild disabled={period !== 'personalizado'}>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal rounded-xl bg-gray-50 border-none",
                      !customDateRange && "text-muted-foreground",
                      period !== 'personalizado' && "opacity-40"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    <span className="truncate">
                      {customDateRange?.from ? (
                        customDateRange.to ? (
                          <>{format(customDateRange.from, "d MMM", { locale: es })} - {format(customDateRange.to, "d MMM", { locale: es })}</>
                        ) : (
                          format(customDateRange.from, "d MMM, y", { locale: es })
                        )
                      ) : (
                        <span>Elige un rango...</span>
                      )}
                    </span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 rounded-2xl shadow-2xl border-none overflow-hidden" align="end">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={customDateRange?.from}
                    selected={customDateRange}
                    onSelect={setCustomDateRange}
                    numberOfMonths={2}
                    locale={es}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex items-end">
              <Button
                variant="ghost"
                onClick={resetFilters}
                className="w-full text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl gap-2 transition-colors font-semibold"
              >
                <FilterX className="h-4 w-4" />
                Limpiar Filtros
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-50/50">
                <TableRow className="hover:bg-transparent border-b border-gray-100">
                  <TableHead className="w-[300px] h-12 text-[10px] uppercase font-black text-muted-foreground tracking-widest pl-6">Empleado</TableHead>
                  <TableHead className="h-12 text-[10px] uppercase font-black text-muted-foreground tracking-widest">Fecha</TableHead>
                  <TableHead className="h-12 text-[10px] uppercase font-black text-muted-foreground tracking-widest">Categoría</TableHead>
                  <TableHead className="h-12 text-[10px] uppercase font-black text-muted-foreground tracking-widest text-right">Hora Registro</TableHead>
                  <TableHead className="w-[100px] h-12 text-right pr-6"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedFichajes.length > 0 ? (
                  paginatedFichajes.map((fichaje) => {
                    const emp = employeeMap.get(fichaje.employeeId);
                    const typeStyle = getTypeStyle(fichaje.type);

                    return (
                      <TableRow key={fichaje.id} className="group hover:bg-primary/[0.02] border-b border-gray-50 transition-colors">
                        <TableCell className="pl-6 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9 border-2 border-white shadow-sm ring-2 ring-gray-100 group-hover:ring-primary/20 transition-all">
                              <AvatarImage src={emp?.avatar} />
                              <AvatarFallback className="bg-primary/5 text-primary text-[10px] font-bold">
                                {emp?.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || <User className="h-4 w-4" />}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="text-sm font-bold truncate">{emp?.name || 'Empleado Desconocido'}</p>
                              <p className="text-[10px] text-muted-foreground font-medium uppercase truncate tracking-tight">
                                {emp?.position || 'Sin cargo'}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className={cn("text-xs font-bold", isToday(fichaje.timestamp) && "text-primary")}>
                              {format(fichaje.timestamp, 'dd MMM yyyy', { locale: es })}
                            </span>
                            <span className="text-[10px] text-muted-foreground capitalize">
                              {format(fichaje.timestamp, 'eeee', { locale: es })}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              'rounded-full px-2.5 py-0.5 border text-[10px] font-bold uppercase tracking-wider',
                              typeStyle.color
                            )}
                          >
                            {typeStyle.icon}
                            {typeStyle.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-col items-end">
                            <span className="text-sm font-black font-mono tracking-tighter tabular-nums text-gray-700">
                              {format(fichaje.timestamp, 'HH:mm:ss')}
                            </span>
                            {fichaje.workModality && (
                              <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-0.5">
                                <MapPin className="h-2 w-2" />
                                {fichaje.workModality}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-xl opacity-0 group-hover:opacity-100 hover:bg-primary/10 hover:text-primary transition-all"
                            onClick={() => setFichajeToView(fichaje)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-xl opacity-0 group-hover:opacity-100 hover:bg-primary/10 hover:text-primary transition-all ml-1"
                            onClick={() => setFichajeToEdit(fichaje)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-48 text-center bg-gray-50/20">
                      <div className="flex flex-col items-center justify-center gap-2 opacity-30">
                        <History className="h-12 w-12" />
                        <p className="text-sm font-medium">No se han encontrado registros</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="bg-gray-50/50 p-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs font-medium text-muted-foreground">
            Mostrando <span className="text-foreground font-black">{paginatedFichajes.length}</span> de <span className="text-foreground font-black">{filteredFichajes.length}</span> registros totales.
          </div>

          <div className="flex items-center gap-3">
            <div className="text-xs font-bold text-muted-foreground mr-2">
              PÁGINA <span className="text-foreground">{currentPage}</span> / {totalPages > 0 ? totalPages : 1}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 rounded-xl bg-white border-gray-200 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all disabled:opacity-30"
                onClick={() => {
                  setCurrentPage(p => p - 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 rounded-xl bg-white border-gray-200 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all disabled:opacity-30"
                onClick={() => {
                  setCurrentPage(p => p + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                disabled={currentPage === totalPages || totalPages === 0}
              >
                Siguiente
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        </CardFooter>
      </Card>
    </>
  );
}
