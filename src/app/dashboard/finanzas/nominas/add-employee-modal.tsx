

'use client';

import { useState, useContext, useTransition, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Calendar as CalendarIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { AuthContext } from '@/context/auth-context';
import { createEmployeeUser } from '@/lib/firebase/admin-actions';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Checkbox } from '@/components/ui/checkbox';
import type { Employee } from '../empleados/types';
import { getAuth } from 'firebase/auth';

interface AddEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEmployeeAdded: () => void;
}

export function AddEmployeeModal({ isOpen, onClose, onEmployeeAdded }: AddEmployeeModalProps) {
  const { user } = useContext(AuthContext);
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [createdUserInfo, setCreatedUserInfo] = useState<{ message: string; tempPassword?: string } | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState('');
  const [professionalGroup, setProfessionalGroup] = useState('');
  const [nif, setNif] = useState('');
  const [socialSecurityNumber, setSocialSecurityNumber] = useState('');
  const [contractType, setContractType] = useState('');
  const [workModality, setWorkModality] = useState('Presencial');
  const [weeklyHours, setWeeklyHours] = useState('40');
  const [annualHours, setAnnualHours] = useState('1710');
  const [salaryType, setSalaryType] = useState<Employee['salaryType']>('Bruto Anual');
  const [convenio, setConvenio] = useState<Employee['convenio']>('Personalizado');
  const [grossAnnualSalary, setGrossAnnualSalary] = useState('');
  const [vacationDays, setVacationDays] = useState('23');
  const [hireDate, setHireDate] = useState<Date | undefined>();
  const [paymentFrequency, setPaymentFrequency] = useState('Mensual');
  const [proratedExtraPays, setProratedExtraPays] = useState(true);
  const [extraPaysConfig, setExtraPaysConfig] = useState('2 Pagas (Julio y Diciembre)');

  const resetForm = () => {
    setName('');
    setEmail('');
    setPhone('');
    setPosition('');
    setProfessionalGroup('');
    setNif('');
    setSocialSecurityNumber('');
    setContractType('');
    setWorkModality('Presencial');
    setWeeklyHours('40');
    setAnnualHours('1710');
    setPaymentFrequency('Mensual');
    setSalaryType('Bruto Anual');
    setConvenio('Personalizado');
    setGrossAnnualSalary('');
    setVacationDays('23');
    setHireDate(undefined);
    setProratedExtraPays(true);
    setExtraPaysConfig('2 Pagas (Julio y Diciembre)');
    setCreatedUserInfo(null);
  };


  useEffect(() => {
    if (salaryType === 'Según Convenio') {
      setGrossAnnualSalary('');
    }
  }, [salaryType]);

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    startTransition(async () => {
      try {
        // Obtener el token de autenticación de Firebase usando getAuth
        const auth = getAuth();
        const token = await auth.currentUser?.getIdToken();

        if (!token) {
          throw new Error('No se pudo obtener el token de autenticación. Por favor, inicia sesión de nuevo.');
        }

        // Primero verificar si el usuario ya existe
        const checkUserResponse = await fetch(`/api/check-user?email=${encodeURIComponent(email)}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        const checkUserResult = await checkUserResponse.json();

        if (checkUserResult.exists) {
          // Si el usuario ya existe, enviar una invitación en lugar de crearlo
          const inviteResponse = await fetch('/api/employees/invite', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              employeeEmail: email,
              message: `Te invitamos a unirte a ${user.displayName || 'nuestra empresa'} como empleado.`
            }),
          });

          const inviteResult = await inviteResponse.json();

          if (inviteResponse.ok) {
            toast({
              title: 'Invitación Enviada',
              description: `Se ha enviado una invitación a ${email} para que se una como empleado.`,
            });
            resetForm();
            onClose();
          } else {
            throw new Error(inviteResult.error || 'No se pudo enviar la invitación.');
          }
        } else {
          // Si el usuario no existe, crearlo normalmente
          const employeeData = {
            name,
            email,
            phone,
            position,
            professionalGroup,
            nif,
            socialSecurityNumber,
            contractType,
            workModality,
            weeklyHours: parseInt(weeklyHours, 10),
            annualHours: parseInt(annualHours, 10),
            paymentFrequency,
            salaryType,
            convenio,
            grossAnnualSalary: salaryType === 'Según Convenio' ? 0 : parseFloat(grossAnnualSalary),
            vacationDays: parseInt(vacationDays, 10),
            proratedExtraPays,
            extraPaysConfig,
            hireDate,
          };

          const response = await fetch('/api/employees', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(employeeData),
          });

          const result = await response.json();

          if (response.ok) {
            if (result && result.message) {
              setCreatedUserInfo({ message: result.message, tempPassword: result.tempPassword });
              onEmployeeAdded();
            } else {
              throw new Error('La API no devolvió una respuesta válida.');
            }
          } else {
            throw new Error(result.error || 'No se pudo crear el empleado.');
          }
        }
      } catch (error: any) {
        toast({
          variant: 'destructive',
          title: 'Error al procesar empleado',
          description: error.message || 'No se pudo procesar el empleado. Inténtalo de nuevo.',
        });
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{createdUserInfo ? 'Empleado Creado' : 'Añadir Nuevo Empleado'}</DialogTitle>
          <DialogDescription>
            {createdUserInfo
              ? 'El empleado ha sido añadido a tu empresa y se ha creado su cuenta.'
              : 'Completa los datos para registrar un nuevo empleado en tu empresa.'}
          </DialogDescription>
        </DialogHeader>

        {createdUserInfo ? (
          <div className="py-4 space-y-4">
            <Alert>
              <AlertTitle>¡Éxito!</AlertTitle>
              <AlertDescription>{createdUserInfo.message}</AlertDescription>
            </Alert>
            {createdUserInfo.tempPassword && (
              <div className="space-y-2">
                <Label>Contraseña Temporal</Label>
                <Input readOnly value={createdUserInfo.tempPassword} />
                <p className="text-xs text-muted-foreground">El empleado deberá usar esta contraseña para su primer inicio de sesión y se le pedirá que la cambie.</p>
              </div>
            )}
            <DialogFooter>
              <Button onClick={handleClose}>Cerrar</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto -mr-6 pr-6 py-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre Completo</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                <Label htmlFor="email">Correo Electrónico</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                 <div className="space-y-2">
                <Label htmlFor="phone">Teléfono</Label>
                <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
            </div>
             <div className="space-y-2">
              <Label htmlFor="position">Puesto</Label>
              <Input id="position" value={position} onChange={(e) => setPosition(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="nif">NIF</Label>
                    <Input id="nif" value={nif} onChange={(e) => setNif(e.target.value)} required />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="ssn">Nº Seg. Social</Label>
                    <Input id="ssn" value={socialSecurityNumber} onChange={(e) => setSocialSecurityNumber(e.target.value)} required />
                </div>
            </div>
             <div className="space-y-2">
                <Label htmlFor="hire-date">Fecha de Contratación</Label>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            variant={"outline"}
                            className={cn("w-full justify-start text-left font-normal", !hireDate && "text-muted-foreground")}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {hireDate ? format(hireDate, "PPP", { locale: es }) : <span>Selecciona una fecha</span>}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={hireDate}
                          onSelect={setHireDate}
                          initialFocus
                          // Añadir estilos personalizados para mejorar la presentación
                          classNames={{
                            months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                            month: "space-y-4",
                            caption: "flex justify-between items-center",
                            caption_label: "text-sm font-medium",
                            nav: "space-x-1 flex items-center",
                            nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
                            nav_button_previous: "",
                            nav_button_next: "",
                            table: "w-full border-collapse",
                            head_row: "flex",
                            head_cell: "w-9 font-normal text-[0.8rem]",
                            row: "flex w-full mt-2",
                            cell: "h-9 w-9 text-center p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                            day: "relative h-9 w-9 p-0 text-sm",
                            day_range_end: "day-range-end",
                            day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                            day_today: "bg-accent text-accent-foreground",
                            day_outside: "day-outside text-muted-foreground opacity-50",
                            day_disabled: "text-muted-foreground opacity-50",
                            day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
                            day_hidden: "invisible",
                          }}
                        />
                    </PopoverContent>
                </Popover>
            </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="contract-type">Tipo de Contrato</Label>
                    <Select value={contractType} onValueChange={setContractType} required>
                        <SelectTrigger><SelectValue placeholder="Selecciona un tipo" /></SelectTrigger>
                        <SelectContent>
                        <SelectItem value="Indefinido">Indefinido</SelectItem>
                        <SelectItem value="Temporal">Temporal</SelectItem>
                        <SelectItem value="Formación">Formación</SelectItem>
                        <SelectItem value="Prácticas">Prácticas</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="work-modality">Modalidad de Trabajo</Label>
                    <Select value={workModality} onValueChange={setWorkModality} required>
                        <SelectTrigger><SelectValue placeholder="Selecciona modalidad" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Presencial">Presencial</SelectItem>
                            <SelectItem value="Mixto">Mixto</SelectItem>
                            <SelectItem value="Teletrabajo">Teletrabajo</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
             <div className="space-y-2">
                <Label htmlFor="professionalGroup">Categoría Profesional</Label>
                <Input id="professionalGroup" value={professionalGroup} onChange={(e) => setProfessionalGroup(e.target.value)} required />
             </div>
             <div className="space-y-2">
                <Label htmlFor="payment-frequency">Frecuencia de Pago</Label>
                    <Select value={paymentFrequency} onValueChange={setPaymentFrequency} required>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Mensual">Mensual</SelectItem>
                        <SelectItem value="Diario">Diario</SelectItem>
                        <SelectItem value="Semanal">Semanal</SelectItem>
                        <SelectItem value="Quincenal">Quincenal</SelectItem>
                        <SelectItem value="Personalizar">Personalizar</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label htmlFor="convenio">Convenio del Trabajador</Label>
                <Select value={convenio} onValueChange={(v) => setConvenio(v as Employee['convenio'])} required>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Personalizado">Personalizado</SelectItem>
                        <SelectItem value="Según convenio">Según convenio</SelectItem>
                    </SelectContent>
                </Select>
            </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="salary-type">Tipo de Salario</Label>
                    <Select value={salaryType} onValueChange={(v) => setSalaryType(v as Employee['salaryType'])} required>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Bruto Anual">Bruto Anual</SelectItem>
                            <SelectItem value="Neto Anual">Neto Anual</SelectItem>
                            <SelectItem value="Según Convenio">Según Convenio</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="salary">Salario Anual (€)</Label>
                    <Input 
                        id="salary" 
                        type="number" 
                        value={grossAnnualSalary} 
                        onChange={(e) => setGrossAnnualSalary(e.target.value)} 
                        required={salaryType !== 'Según Convenio'}
                        disabled={salaryType === 'Según Convenio'}
                    />
                </div>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="weekly-hours">Horas Semanales</Label>
                    <Input id="weekly-hours" type="number" value={weeklyHours} onChange={(e) => setWeeklyHours(e.target.value)} required />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="annual-hours">Jornada Anual (horas)</Label>
                    <Input id="annual-hours" type="number" value={annualHours} onChange={(e) => setAnnualHours(e.target.value)} required />
                </div>
             </div>
             <div className="space-y-2">
                <Label htmlFor="vacation-days">Días de Vacaciones Anuales laborables</Label>
                <Input id="vacation-days" type="number" value={vacationDays} onChange={(e) => setVacationDays(e.target.value)} required />
            </div>
             <div className="space-y-4 pt-2">
                <div className="flex items-center space-x-2">
                    <Checkbox id="prorated-pays" checked={proratedExtraPays} onCheckedChange={(checked) => setProratedExtraPays(checked as boolean)} />
                    <Label htmlFor="prorated-pays" className="text-sm font-normal">Prorratear pagas extra</Label>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="extra-pays-config">Configuración de Pagas Extra</Label>
                    <Select value={extraPaysConfig} onValueChange={(v) => setExtraPaysConfig(v as any)}>
                        <SelectTrigger id="extra-pays-config">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="2 Pagas (Julio y Diciembre)">2 Pagas (Julio y Diciembre)</SelectItem>
                            <SelectItem value="3 Pagas (Julio, Diciembre y Beneficios)">3 Pagas (Julio, Diciembre y Beneficios)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
             <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={handleClose} disabled={isPending}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isPending ? 'Creando...' : 'Crear Empleado'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
