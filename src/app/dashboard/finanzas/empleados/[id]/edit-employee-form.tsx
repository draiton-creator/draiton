

'use client';

import { useState, useTransition, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Calendar as CalendarIcon, Percent, AlertTriangle, User, Mail, Phone, Briefcase, GraduationCap, IdCard, Shield, Flag, Globe, Home, MapPin, Building } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Timestamp } from 'firebase/firestore';
import type { Employee, WorkSchedule } from '../types';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format, isValid, differenceInMinutes, parse } from 'date-fns';
import { es } from 'date-fns/locale';
import { updateEmployeeAction } from '@/lib/firebase/admin-actions';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { EmployeePortalCard } from './employee-portal-card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { WorkScheduleForm, calculateTotalHours } from './work-schedule';
import { Switch } from '@/components/ui/switch';

interface EditEmployeeFormProps {
  onClose: () => void;
  employee: Employee;
}

export function EditEmployeeForm({ onClose, employee }: EditEmployeeFormProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  // Form state initialized from employee prop
  const [name, setName] = useState(employee.name);
  const [email, setEmail] = useState(employee.email);
  const [phone, setPhone] = useState(employee.phone || '');
  const [position, setPosition] = useState(employee.position);
  const [professionalGroup, setProfessionalGroup] = useState(employee.professionalGroup || '');
  const [nif, setNif] = useState(employee.nif);
  const [socialSecurityNumber, setSocialSecurityNumber] = useState(employee.socialSecurityNumber);
  const [contractType, setContractType] = useState(employee.contractType);
  const [workModality, setWorkModality] = useState(employee.workModality || 'Presencial');
  const [presencialPercentage, setPresencialPercentage] = useState(String(employee.presencialPercentage || 50));
  const [remotePercentage, setRemotePercentage] = useState(String(employee.remotePercentage || 50));
  const [weeklyHours, setWeeklyHours] = useState(String(employee.weeklyHours || 40));
  const [annualHours, setAnnualHours] = useState(String(employee.annualHours || 1710));
  const [vacationDays, setVacationDays] = useState(String(employee.vacationDays || 23));
  const [paymentFrequency, setPaymentFrequency] = useState(employee.paymentFrequency || 'Mensual');
  const [salaryType, setSalaryType] = useState<Employee['salaryType']>(employee.salaryType || 'Bruto Anual');
  const [convenio, setConvenio] = useState<Employee['convenio']>(employee.convenio || 'Personalizado');
  const [grossAnnualSalary, setGrossAnnualSalary] = useState(String(employee.grossAnnualSalary));
  const [proratedExtraPays, setProratedExtraPays] = useState(employee.proratedExtraPays ?? true);
  const [extraPaysConfig, setExtraPaysConfig] = useState(employee.extraPaysConfig || '2 Pagas (Julio y Diciembre)');
  const [workSchedule, setWorkSchedule] = useState<WorkSchedule | undefined>(employee.workSchedule);
  const [strictSchedule, setStrictSchedule] = useState(employee.strictSchedule ?? true);
  const [courtesyMargin, setCourtesyMargin] = useState(String(employee.courtesyMargin || 10));
  // Nuevos campos
  const [birthDate, setBirthDate] = useState<Date | undefined>(() => {
    if (!employee.birthDate) return undefined;
    const date = employee.birthDate instanceof Timestamp ? employee.birthDate.toDate() : new Date(employee.birthDate);
    return isValid(date) ? date : undefined;
  });
  const [nationality, setNationality] = useState(employee.nationality || '');
  const [educationLevel, setEducationLevel] = useState(employee.educationLevel || '');
  const [addressMunicipality, setAddressMunicipality] = useState(employee.addressMunicipality || '');
  const [addressPostalCode, setAddressPostalCode] = useState(employee.addressPostalCode || '');
  const [addressCountry, setAddressCountry] = useState(employee.addressCountry || '');
  const [workAddress, setWorkAddress] = useState(employee.workAddress || '');
  const [gender, setGender] = useState<'hombre' | 'mujer' | 'no_definido' | undefined>(employee.gender || undefined);
  const [workAddressPostalCode, setWorkAddressPostalCode] = useState(employee.workAddressPostalCode || '');
  const [maritalStatus, setMaritalStatus] = useState<'soltero' | 'casado' | 'divorciado' | 'viudo' | undefined>(employee.maritalStatus || undefined);
  const [numberOfChildren, setNumberOfChildren] = useState<number>(employee.numberOfChildren || 0);


  const [hireDate, setHireDate] = useState<Date | undefined>(() => {
    if (!employee.hireDate) return undefined;
    const date = employee.hireDate instanceof Timestamp ? employee.hireDate.toDate() : new Date(employee.hireDate);
    return isValid(date) ? date : undefined;
  });

  const totalScheduledHours = useMemo(() => calculateTotalHours(workSchedule), [workSchedule]);

  useEffect(() => {
    setName(employee.name);
    setEmail(employee.email);
    setPhone(employee.phone || '');
    setPosition(employee.position);
    setProfessionalGroup(employee.professionalGroup || '');
    setNif(employee.nif);
    setSocialSecurityNumber(employee.socialSecurityNumber);
    setContractType(employee.contractType);
    setWorkModality(employee.workModality || 'Presencial');
    setPresencialPercentage(String(employee.presencialPercentage || 50));
    setRemotePercentage(String(employee.remotePercentage || 50));
    setWeeklyHours(String(employee.weeklyHours || 40));
    setAnnualHours(String(employee.annualHours || 1710));
    setVacationDays(String(employee.vacationDays || 23));
    setPaymentFrequency(employee.paymentFrequency || 'Mensual');
    setSalaryType(employee.salaryType || 'Bruto Anual');
    setConvenio(employee.convenio || 'Personalizado');
    setGrossAnnualSalary(String(employee.grossAnnualSalary));
    setProratedExtraPays(employee.proratedExtraPays ?? true);
    setExtraPaysConfig(employee.extraPaysConfig || '2 Pagas (Julio y Diciembre)');
    setWorkSchedule(employee.workSchedule);
    setStrictSchedule(employee.strictSchedule ?? true);
    setCourtesyMargin(String(employee.courtesyMargin || 10));
    // Actualizar nuevos campos
    setBirthDate(() => {
      if (!employee.birthDate) return undefined;
      const date = employee.birthDate instanceof Timestamp ? employee.birthDate.toDate() : new Date(employee.birthDate);
      return isValid(date) ? date : undefined;
    });
    setNationality(employee.nationality || '');
    setEducationLevel(employee.educationLevel || '');
    setAddressMunicipality(employee.addressMunicipality || '');
    setAddressPostalCode(employee.addressPostalCode || '');
    setAddressCountry(employee.addressCountry || '');
    setWorkAddress(employee.workAddress || '');
    setGender(employee.gender || undefined);
    setWorkAddressPostalCode(employee.workAddressPostalCode || '');
    setMaritalStatus(employee.maritalStatus || undefined);
    setNumberOfChildren(employee.numberOfChildren || 0);
    if (employee.hireDate) {
      const date = employee.hireDate instanceof Timestamp ? employee.hireDate.toDate() : new Date(employee.hireDate);
       if (isValid(date)) {
        setHireDate(date);
      }
    } else {
        setHireDate(undefined);
    }
  }, [employee]);

  useEffect(() => {
    if (salaryType === 'Según Convenio') {
      setGrossAnnualSalary('0');
    }
  }, [salaryType]);
  
  const handlePresencialPercentageChange = (value: string) => {
    const numValue = parseInt(value, 10);
    if (isNaN(numValue) || numValue < 0) {
        setPresencialPercentage('0');
        setRemotePercentage('100');
    } else if (numValue > 100) {
        setPresencialPercentage('100');
        setRemotePercentage('0');
    } else {
        setPresencialPercentage(String(numValue));
        setRemotePercentage(String(100 - numValue));
    }
  };

  const handleRemotePercentageChange = (value: string) => {
      const numValue = parseInt(value, 10);
      if (isNaN(numValue) || numValue < 0) {
          setRemotePercentage('0');
          setPresencialPercentage('100');
      } else if (numValue > 100) {
          setRemotePercentage('100');
          setPresencialPercentage('0');
      } else {
          setRemotePercentage(String(numValue));
          setPresencialPercentage(String(100 - numValue));
      }
  };


  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const updatedData: Partial<Employee> = {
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
        vacationDays: parseInt(vacationDays, 10),
        paymentFrequency,
        salaryType,
        convenio,
        grossAnnualSalary: salaryType === 'Según Convenio' ? 0 : parseFloat(grossAnnualSalary),
        proratedExtraPays,
        extraPaysConfig: extraPaysConfig,
        hireDate: hireDate || undefined,
        workSchedule: workSchedule,
        strictSchedule,
        courtesyMargin: parseInt(courtesyMargin, 10),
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

      if (workModality === 'Mixto') {
        updatedData.presencialPercentage = parseInt(presencialPercentage, 10);
        updatedData.remotePercentage = parseInt(remotePercentage, 10);
      }

      const result = await updateEmployeeAction(employee.id, updatedData);

      if (result.success) {
         toast({
          title: 'Empleado Actualizado',
          description: `Los datos de ${name} se han guardado correctamente.`,
        });
        onClose();
      } else {
         toast({
          variant: 'destructive',
          title: 'Error al actualizar',
          description: result.error || 'No se pudo actualizar el empleado.',
        });
      }
    });
  };

  const hoursMatch = totalScheduledHours === parseFloat(weeklyHours);

  return (
    <form onSubmit={handleUpdate} className="space-y-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 p-4 rounded-xl">
        <Accordion type="multiple" className="w-full space-y-4">
            <AccordionItem value="item-1">
                <AccordionTrigger className="bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center justify-between w-full pr-2">
                        <span className="font-semibold text-blue-700 dark:text-blue-300">Datos Personales de {name}</span>
                    </div>
                </AccordionTrigger>
                <AccordionContent className="space-y-4 pt-4">
                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-blue-500" />
                          <Label htmlFor="edit-name" className="font-semibold text-gray-800 dark:text-gray-200">Nombre Completo</Label>
                        </div>
                        <Input
                          id="edit-name"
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
                            <Label htmlFor="edit-email" className="font-semibold text-gray-800 dark:text-gray-200">Correo Electrónico</Label>
                          </div>
                          <Input
                            id="edit-email"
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
                            <Label htmlFor="edit-phone" className="font-semibold text-gray-800 dark:text-gray-200">Teléfono</Label>
                          </div>
                          <Input
                            id="edit-phone"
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
                              <Label htmlFor="edit-position" className="font-semibold text-gray-800 dark:text-gray-200">Puesto</Label>
                            </div>
                            <Input
                              id="edit-position"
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
                            <Label htmlFor="edit-nif" className="font-semibold text-gray-800 dark:text-gray-200">NIF/DNI/NIE</Label>
                          </div>
                          <Input
                            id="edit-nif"
                            value={nif}
                            onChange={(e) => setNif(e.target.value)}
                            required
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                          />
                        </div>

                        <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-blue-500" />
                            <Label htmlFor="edit-ssn" className="font-semibold text-gray-800 dark:text-gray-200">Nº Seg. Social</Label>
                          </div>
                          <Input
                            id="edit-ssn"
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
                            <SelectTrigger className="border-gray-300 focus:border-blue-500 focus:ring-blue-500">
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
                            <SelectTrigger className="border-gray-300 focus:border-blue-500 focus:ring-blue-500">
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
                </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
                <AccordionTrigger className="bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center justify-between w-full pr-2">
                        <span className="font-semibold text-blue-700 dark:text-blue-300">Datos del Contrato</span>
                    </div>
                </AccordionTrigger>
                <AccordionContent className="space-y-4 pt-4">
                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="h-4 w-4 text-blue-500" />
                          <Label htmlFor="hire-date" className="font-semibold text-gray-800 dark:text-gray-200">Fecha de Contratación</Label>
                        </div>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant={"outline"}
                                    className={cn("w-full justify-start text-left font-normal border-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700", !hireDate && "text-muted-foreground")}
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
                                    captionLayout="dropdown-buttons"
                                    fromYear={1980}
                                    toYear={new Date().getFullYear()}
                                    initialFocus
                                    locale={es}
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
                        <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <div className="flex items-center gap-2">
                              <Briefcase className="h-4 w-4 text-blue-500" />
                              <Label htmlFor="edit-contract-type" className="font-semibold text-gray-800 dark:text-gray-200">Tipo de Contrato</Label>
                            </div>
                            <Select value={contractType} onValueChange={(v) => setContractType(v as any)} required>
                                <SelectTrigger className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"><SelectValue placeholder="Selecciona un tipo" /></SelectTrigger>
                                <SelectContent>
                                <SelectItem value="Indefinido">Indefinido</SelectItem>
                                <SelectItem value="Temporal">Temporal</SelectItem>
                                <SelectItem value="Formación">Formación</SelectItem>
                                <SelectItem value="Prácticas">Prácticas</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-blue-500" />
                              <Label htmlFor="work-modality" className="font-semibold text-gray-800 dark:text-gray-200">Modalidad de Trabajo</Label>
                            </div>
                            <Select value={workModality} onValueChange={(v) => setWorkModality(v as any)} required>
                                <SelectTrigger className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Presencial">Presencial</SelectItem>
                                    <SelectItem value="Mixto">Mixto</SelectItem>
                                    <SelectItem value="Teletrabajo">Teletrabajo</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    {workModality === 'Mixto' && (
                        <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="presencial-percentage">Presencial (%)</Label>
                                    <div className="relative">
                                        <Input id="presencial-percentage" type="number" value={presencialPercentage} onChange={e => handlePresencialPercentageChange(e.target.value)} className="pr-8 border-gray-300 focus:border-blue-500 focus:ring-blue-500" />
                                        <Percent className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="remote-percentage">Teletrabajo (%)</Label>
                                    <div className="relative">
                                        <Input id="remote-percentage" type="number" value={remotePercentage} onChange={e => handleRemotePercentageChange(e.target.value)} className="pr-8 border-gray-300 focus:border-blue-500 focus:ring-blue-500" />
                                        <Percent className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-blue-500" />
                          <Label htmlFor="professionalGroup" className="font-semibold text-gray-800 dark:text-gray-200">Categoría Profesional</Label>
                        </div>
                        <Input
                          id="professionalGroup"
                          value={professionalGroup}
                          onChange={(e) => setProfessionalGroup(e.target.value)}
                          required
                          className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                        />
                    </div>
                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-blue-500" />
                          <Label htmlFor="payment-frequency" className="font-semibold text-gray-800 dark:text-gray-200">Frecuencia de Pago</Label>
                        </div>
                        <Select value={paymentFrequency} onValueChange={(value) => setPaymentFrequency(value as "Mensual" | "Diario" | "Semanal" | "Quincenal" | "Personalizar")} required>
                            <SelectTrigger className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Mensual">Mensual</SelectItem>
                                <SelectItem value="Diario">Diario</SelectItem>
                                <SelectItem value="Semanal">Semanal</SelectItem>
                                <SelectItem value="Quincenal">Quincenal</SelectItem>
                                <SelectItem value="Personalizar">Personalizar</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-blue-500" />
                          <Label htmlFor="convenio" className="font-semibold text-gray-800 dark:text-gray-200">Convenio del Trabajador</Label>
                        </div>
                        <Select value={convenio} onValueChange={(v) => setConvenio(v as Employee['convenio'])} required>
                            <SelectTrigger className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Personalizado">Personalizado</SelectItem>
                                <SelectItem value="Según convenio">Según convenio</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-blue-500" />
                              <Label htmlFor="salary-type" className="font-semibold text-gray-800 dark:text-gray-200">Tipo de Salario</Label>
                            </div>
                            <Select value={salaryType} onValueChange={(v) => setSalaryType(v as Employee['salaryType'])} required>
                                <SelectTrigger className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Bruto Anual">Bruto Anual</SelectItem>
                                    <SelectItem value="Neto Anual">Neto Anual</SelectItem>
                                    <SelectItem value="Según Convenio">Según Convenio</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-blue-500" />
                              <Label htmlFor="edit-salary" className="font-semibold text-gray-800 dark:text-gray-200">Salario Anual (€)</Label>
                            </div>
                            <Input
                                id="edit-salary"
                                type="number"
                                value={grossAnnualSalary}
                                onChange={(e) => setGrossAnnualSalary(e.target.value)}
                                required={salaryType !== 'Según Convenio'}
                                disabled={salaryType === 'Según Convenio'}
                                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-blue-500" />
                              <Label htmlFor="edit-weekly-hours" className="font-semibold text-gray-800 dark:text-gray-200">Horas Semanales</Label>
                            </div>
                            <Input
                                id="edit-weekly-hours"
                                type="number"
                                value={weeklyHours}
                                onChange={(e) => setWeeklyHours(e.target.value)}
                                required
                                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                            />
                        </div>
                        <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-blue-500" />
                              <Label htmlFor="edit-annual-hours" className="font-semibold text-gray-800 dark:text-gray-200">Jornada Anual (horas)</Label>
                            </div>
                            <Input
                                id="edit-annual-hours"
                                type="number"
                                value={annualHours}
                                onChange={(e) => setAnnualHours(e.target.value)}
                                required
                                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                            />
                        </div>
                    </div>
                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-blue-500" />
                          <Label htmlFor="vacation-days" className="font-semibold text-gray-800 dark:text-gray-200">Días de Vacaciones Anuales laborables</Label>
                        </div>
                        <Input
                          id="vacation-days"
                          type="number"
                          value={vacationDays}
                          onChange={(e) => setVacationDays(e.target.value)}
                          required
                          className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                        />
                    </div>
                    <div className="space-y-4 pt-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center space-x-2">
                            <Checkbox id="edit-prorated-pays" checked={proratedExtraPays} onCheckedChange={(checked) => setProratedExtraPays(checked as boolean)} />
                            <Label htmlFor="edit-prorated-pays" className="text-sm font-normal">Prorratear pagas extra</Label>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="extra-pays-config">Configuración de Pagas Extra</Label>
                            <Select value={extraPaysConfig} onValueChange={(v) => setExtraPaysConfig(v as any)}>
                                <SelectTrigger id="extra-pays-config" className="border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="2 Pagas (Julio y Diciembre)">2 Pagas (Julio y Diciembre)</SelectItem>
                                    <SelectItem value="3 Pagas (Julio, Diciembre y Beneficios)">3 Pagas (Julio, Diciembre y Beneficios)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
                <AccordionTrigger className="bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center justify-between w-full pr-2">
                        <span className="font-semibold text-blue-700 dark:text-blue-300">Horario Semanal de Trabajo</span>
                        {!hoursMatch && (
                            <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400 text-xs">
                                <AlertTriangle className="h-4 w-4"/>
                                <span>El horario no coincide</span>
                            </div>
                        )}
                    </div>
                </AccordionTrigger>
                <AccordionContent className="pt-4 space-y-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-4 rounded-b-lg">
                    <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="h-4 w-4 text-blue-500" />
                          <Label className="font-semibold text-gray-800 dark:text-gray-200">Horas contratadas vs planificadas</Label>
                        </div>
                        <div className="p-4 bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/50 dark:to-indigo-900/50 rounded-xl flex justify-between items-center text-sm border border-blue-200 dark:border-blue-800 shadow-sm">
                            <span className="font-semibold text-blue-700 dark:text-blue-300">Horas contratadas:</span>
                            <span className="font-bold text-blue-800 dark:text-blue-200">{weeklyHours}h / semana</span>
                            <span className="font-semibold text-blue-700 dark:text-blue-300">Horas planificadas:</span>
                            <span className={cn("font-bold", hoursMatch ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400")}>
                                {totalScheduledHours.toFixed(2)}h / semana
                            </span>
                        </div>
                    </div>
                    <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <WorkScheduleForm initialSchedule={workSchedule} onChange={setWorkSchedule} />
                    </div>
                    <Separator className="my-4 bg-blue-200 dark:bg-blue-800"/>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-blue-500" />
                                <Label htmlFor="strict-schedule" className="font-semibold text-gray-800 dark:text-gray-200">
                                    Ser estricto con el horario en fichajes
                                </Label>
                            </div>
                            <div className="flex items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                    <p className="text-xs text-gray-600 dark:text-gray-400">
                                        Alertar sobre fichajes fuera de horario y registrar la incidencia.
                                    </p>
                                </div>
                                <Switch
                                    id="strict-schedule"
                                    checked={strictSchedule}
                                    onCheckedChange={setStrictSchedule}
                                />
                            </div>
                        </div>
                        <div className="space-y-2 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-blue-500" />
                                <Label htmlFor="courtesy-margin" className="font-semibold text-gray-800 dark:text-gray-200">Margen de cortesía (minutos)</Label>
                            </div>
                            <Input
                                id="courtesy-margin"
                                type="number"
                                value={courtesyMargin}
                                onChange={(e) => setCourtesyMargin(e.target.value)}
                                disabled={!strictSchedule}
                                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                            />
                        </div>
                    </div>
                </AccordionContent>
            </AccordionItem>
        </Accordion>
        
        <Separator className="my-6" />

        <EmployeePortalCard employee={employee} />
        
        <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isPending ? 'Guardando...' : 'Guardar Cambios'}
            </Button>
        </div>
    </form>
  );
}
