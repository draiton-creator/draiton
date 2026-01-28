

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
import { Loader2, Calendar as CalendarIcon, Upload, User, CheckCircle, Mail, Phone, Briefcase, GraduationCap, IdCard, Shield, Flag, Globe, Home, MapPin, Building } from 'lucide-react';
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
  // Nuevos campos
  const [birthDate, setBirthDate] = useState<Date | undefined>();
  const [nationality, setNationality] = useState('');
  const [educationLevel, setEducationLevel] = useState('');
  const [addressMunicipality, setAddressMunicipality] = useState('');
  const [addressPostalCode, setAddressPostalCode] = useState('');
  const [addressCountry, setAddressCountry] = useState('');
  const [workAddress, setWorkAddress] = useState('');
  const [gender, setGender] = useState<'hombre' | 'mujer' | 'no_definido' | undefined>(undefined);
  const [workAddressPostalCode, setWorkAddressPostalCode] = useState('');
  const [maritalStatus, setMaritalStatus] = useState<'soltero' | 'casado' | 'divorciado' | 'viudo' | undefined>(undefined);
  const [numberOfChildren, setNumberOfChildren] = useState<number>(0);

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
    // Resetear nuevos campos
    setBirthDate(undefined);
    setNationality('');
    setEducationLevel('');
    setAddressMunicipality('');
    setAddressPostalCode('');
    setAddressCountry('');
    setWorkAddress('');
    setGender(undefined);
    setWorkAddressPostalCode('');
    setMaritalStatus(undefined);
    setNumberOfChildren(0);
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

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>, fileType: 'csv' | 'excel' | 'pdf') => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileType', fileType);

    try {
      const auth = getAuth();
      const token = await auth.currentUser?.getIdToken();

      if (!token) {
        throw new Error('No se pudo obtener el token de autenticación.');
      }

      const response = await fetch('/api/employees/import', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (response.ok) {
        toast({
          title: 'Importación exitosa',
          description: `Se han importado ${result.importedCount} empleados desde el archivo ${fileType.toUpperCase()}.`,
        });
        onEmployeeAdded(); // Actualizar la lista de empleados
      } else {
        throw new Error(result.error || `Error al importar el archivo ${fileType.toUpperCase()}.`);
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error al importar',
        description: error.message || `No se pudo importar el archivo ${fileType.toUpperCase()}.`,
      });
    }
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
            // Nuevos campos
            birthDate,
            nationality,
            educationLevel,
            addressMunicipality,
            addressPostalCode,
            addressCountry,
            workAddress,
            gender,
            workAddressPostalCode,
            maritalStatus,
            numberOfChildren,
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
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-purple-500"></div>
        <DialogHeader className="pb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
              <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">
                {createdUserInfo ? 'Empleado Creado' : 'Añadir Nuevo Empleado'}
              </DialogTitle>
              <DialogDescription className="text-gray-600 dark:text-gray-400 mt-1">
                {createdUserInfo
                  ? 'El empleado ha sido añadido a tu empresa y se ha creado su cuenta.'
                  : 'Completa los datos para registrar un nuevo empleado en tu empresa.'}
              </DialogDescription>
            </div>
          </div>

          {/* Sección de importación de empleados */}
          {!createdUserInfo && (
            <div className="mt-4 p-4 border-2 border-dashed border-blue-200 dark:border-blue-900/50 rounded-xl bg-blue-50/50 dark:bg-blue-900/10">
              <div className="flex items-center gap-2 mb-2">
                <Upload className="h-4 w-4 text-blue-500" />
                <h3 className="font-semibold text-blue-700 dark:text-blue-400">¿Prefieres importar empleados?</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-gray-700 dark:text-gray-300">CSV</Label>
                  <div className="flex">
                    <Input type="file" accept=".csv" className="text-xs" onChange={(e) => handleFileUpload(e, 'csv')} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-gray-700 dark:text-gray-300">Excel</Label>
                  <div className="flex">
                    <Input type="file" accept=".xlsx,.xls" className="text-xs" onChange={(e) => handleFileUpload(e, 'excel')} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-gray-700 dark:text-gray-300">PDF</Label>
                  <div className="flex">
                    <Input type="file" accept=".pdf" className="text-xs" onChange={(e) => handleFileUpload(e, 'pdf')} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogHeader>

        {createdUserInfo ? (
          <div className="py-4 space-y-4">
            <Alert className="border-green-200 bg-green-50 dark:bg-green-900/20">
              <AlertTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                ¡Éxito!
              </AlertTitle>
              <AlertDescription className="text-green-700 dark:text-green-300">{createdUserInfo.message}</AlertDescription>
            </Alert>
            {createdUserInfo.tempPassword && (
              <div className="space-y-2">
                <Label className="text-green-700 dark:text-green-300">Contraseña Temporal</Label>
                <Input readOnly value={createdUserInfo.tempPassword} className="bg-green-50 dark:bg-green-900/20" />
                <p className="text-xs text-green-600 dark:text-green-400">El empleado deberá usar esta contraseña para su primer inicio de sesión y se le pedirá que la cambie.</p>
              </div>
            )}
            <DialogFooter>
              <Button onClick={handleClose} className="bg-green-600 hover:bg-green-700">Cerrar</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto -mr-6 pr-6 py-4 space-y-6">
            <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-blue-500" />
                <Label htmlFor="name" className="font-semibold text-gray-800 dark:text-gray-200">Nombre Completo</Label>
              </div>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-blue-500" />
                  <Label htmlFor="email" className="font-semibold text-gray-800 dark:text-gray-200">Correo Electrónico</Label>
                </div>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-blue-500" />
                  <Label htmlFor="phone" className="font-semibold text-gray-800 dark:text-gray-200">Teléfono</Label>
                </div>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="position" className="font-semibold text-gray-800 dark:text-gray-200">Puesto</Label>
                    </div>
                    <Input
                      id="position"
                      value={position}
                      onChange={(e) => setPosition(e.target.value)}
                      required
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="education-level" className="font-semibold text-gray-800 dark:text-gray-200">Nivel Formativo</Label>
                    </div>
                    <Input
                      id="education-level"
                      value={educationLevel}
                      onChange={(e) => setEducationLevel(e.target.value)}
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <IdCard className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="nif" className="font-semibold text-gray-800 dark:text-gray-200">NIF/DNI/NIE</Label>
                    </div>
                    <Input
                      id="nif"
                      value={nif}
                      onChange={(e) => setNif(e.target.value)}
                      required
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="ssn" className="font-semibold text-gray-800 dark:text-gray-200">Nº Seg. Social</Label>
                    </div>
                    <Input
                      id="ssn"
                      value={socialSecurityNumber}
                      onChange={(e) => setSocialSecurityNumber(e.target.value)}
                      required
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>
            </div>

            {/* Nuevos campos - Datos personales adicionales */}
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Flag className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="nationality" className="font-semibold text-gray-800 dark:text-gray-200">Nacionalidad</Label>
                    </div>
                    <Input
                      id="nationality"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="address-country" className="font-semibold text-gray-800 dark:text-gray-200">País Domicilio</Label>
                    </div>
                    <Input
                      id="address-country"
                      value={addressCountry}
                      onChange={(e) => setAddressCountry(e.target.value)}
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Home className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="address-municipality" className="font-semibold text-gray-800 dark:text-gray-200">Municipio del Domicilio</Label>
                    </div>
                    <Input
                      id="address-municipality"
                      value={addressMunicipality}
                      onChange={(e) => setAddressMunicipality(e.target.value)}
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>

                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="address-postal-code" className="font-semibold text-gray-800 dark:text-gray-200">Código Postal</Label>
                    </div>
                    <Input
                      id="address-postal-code"
                      value={addressPostalCode}
                      onChange={(e) => setAddressPostalCode(e.target.value)}
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Building className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="work-address" className="font-semibold text-gray-800 dark:text-gray-200">Dirección Centro de Trabajo</Label>
                    </div>
                    <Input
                      id="work-address"
                      value={workAddress}
                      onChange={(e) => setWorkAddress(e.target.value)}
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>

                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="work-address-postal-code" className="font-semibold text-gray-800 dark:text-gray-200">Código Postal Centro de Trabajo</Label>
                    </div>
                    <Input
                      id="work-address-postal-code"
                      value={workAddressPostalCode}
                      onChange={(e) => setWorkAddressPostalCode(e.target.value)}
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <CalendarIcon className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="birth-date" className="font-semibold text-gray-800 dark:text-gray-200">Fecha de Nacimiento</Label>
                    </div>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant={"outline"}
                                className={cn("w-full justify-start text-left font-normal border-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700", !birthDate && "text-muted-foreground")}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {birthDate ? format(birthDate, "PPP", { locale: es }) : <span>Selecciona una fecha</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar
                              mode="single"
                              selected={birthDate}
                              onSelect={setBirthDate}
                              initialFocus
                              fromYear={1900}
                              toYear={new Date().getFullYear()}
                              captionLayout="dropdown-buttons"
                              locale={es}
                            />
                        </PopoverContent>
                    </Popover>
                </div>

                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="gender" className="font-semibold text-gray-800 dark:text-gray-200">Sexo</Label>
                    </div>
                    <Select value={gender} onValueChange={(v: any) => setGender(v as 'hombre' | 'mujer' | 'no_definido')}>
                        <SelectTrigger>
                            <SelectValue placeholder="Selecciona sexo" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="hombre">Hombre</SelectItem>
                            <SelectItem value="mujer">Mujer</SelectItem>
                            <SelectItem value="no_definido">No Definido</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="marital-status" className="font-semibold text-gray-800 dark:text-gray-200">Casado/a</Label>
                    </div>
                    <Select value={maritalStatus} onValueChange={(v: any) => setMaritalStatus(v as 'soltero' | 'casado' | 'divorciado' | 'viudo')}>
                        <SelectTrigger>
                            <SelectValue placeholder="Selecciona estado civil" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="soltero">Soltero/a</SelectItem>
                            <SelectItem value="casado">Casado/a</SelectItem>
                            <SelectItem value="divorciado">Divorciado/a</SelectItem>
                            <SelectItem value="viudo">Viudo/a</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="number-of-children" className="font-semibold text-gray-800 dark:text-gray-200">Número de Hijos</Label>
                    </div>
                    <Input
                      id="number-of-children"
                      type="number"
                      value={numberOfChildren}
                      onChange={(e) => setNumberOfChildren(parseInt(e.target.value) || 0)}
                      min="0"
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>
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

            {/* Nuevos campos */}
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="marital-status" className="font-semibold text-gray-800 dark:text-gray-200">Estado Civil</Label>
                    </div>
                    <Select value={maritalStatus} onValueChange={(v: any) => setMaritalStatus(v as 'soltero' | 'casado' | 'divorciado' | 'viudo')}>
                        <SelectTrigger>
                            <SelectValue placeholder="Selecciona estado civil" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="soltero">Soltero/a</SelectItem>
                            <SelectItem value="casado">Casado/a</SelectItem>
                            <SelectItem value="divorciado">Divorciado/a</SelectItem>
                            <SelectItem value="viudo">Viudo/a</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-blue-500" />
                      <Label htmlFor="number-of-children" className="font-semibold text-gray-800 dark:text-gray-200">Número de Hijos</Label>
                    </div>
                    <Input
                      id="number-of-children"
                      type="number"
                      value={numberOfChildren}
                      onChange={(e) => setNumberOfChildren(parseInt(e.target.value) || 0)}
                      min="0"
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    />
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
