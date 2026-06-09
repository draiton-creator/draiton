

/*
 * Aplicación: Draiton
 * Desarrollador: Diego Gómez Marín
 * Año: 2026
 * Descripción: Componente principal del dashboard del empleado con funcionalidades de edición de datos personales y descarga de PDF
 */

'use client';

import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { doc, onSnapshot, Timestamp, updateDoc } from 'firebase/firestore';
import type { Employee } from '../finanzas/empleados/types';
import { generateEmployeeDataPDF } from './generate-employee-data-pdf';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, Mail, Phone, Calendar, Briefcase, FileText, Hash, BadgeInfo, Coins, Clock, GraduationCap, Flag, Globe, Home, MapPin, Building, User, Calendar as CalendarIcon, Baby } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { TrainingModule } from './training-module';

// Componente para campos editables simples
const EditableSimpleField = ({ icon: Icon, label, value, field, employeeData, updateEmployeeField }: {
    icon: React.ElementType,
    label: string,
    value: string | number | null | undefined,
    field: keyof Employee,
    employeeData: Employee | null,
    updateEmployeeField: (field: keyof Employee, value: any) => Promise<void>
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState<string>('');
    const [originalValue, setOriginalValue] = useState<string>('');

    useEffect(() => {
        setEditValue(value?.toString() || '');
        setOriginalValue(value?.toString() || '');
    }, [value]);

    const handleSave = async () => {
        if (editValue !== originalValue) {
            let processedValue: any = editValue;

            // Si el campo es un número, convertirlo
            if (field === 'numberOfChildren') {
                processedValue = editValue ? parseInt(editValue, 10) : null;
            }

            await updateEmployeeField(field, processedValue);
        }
        setIsEditing(false);
    };

    const handleCancel = () => {
        setEditValue(originalValue);
        setIsEditing(false);
    };

    const handleEditClick = () => {
        setIsEditing(true);
    };

    return (
        <div className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex flex-col">
                <Icon className="h-5 w-5 text-blue-500 flex-shrink-0" />
            </div>
            <div className="flex-1">
                <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
                </div>
                {isEditing ? (
                    <div className="flex items-center gap-2 mt-1">
                        <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="flex-1 border rounded px-2 py-1 text-sm"
                            autoFocus
                        />
                        <button
                            onClick={handleSave}
                            className="text-green-600 hover:text-green-800 text-sm"
                        >
                            ✓
                        </button>
                        <button
                            onClick={handleCancel}
                            className="text-red-600 hover:text-red-800 text-sm"
                        >
                            ✕
                        </button>
                    </div>
                ) : (
                    <div className="flex items-center justify-between mt-1">
                        <p className="font-medium text-gray-900 dark:text-gray-100 break-words">
                            {value || 'No especificado'}
                        </p>
                        <button
                            onClick={handleEditClick}
                            className="ml-2 text-gray-500 hover:text-blue-500 focus:outline-none"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                            </svg>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

// Componente específico para el campo de género
const EditableGenderField = ({ employeeData, updateEmployeeField }: {
    employeeData: Employee | null,
    updateEmployeeField: (field: keyof Employee, value: any) => Promise<void>
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [selectedGender, setSelectedGender] = useState(employeeData?.gender || '');

    useEffect(() => {
        setSelectedGender(employeeData?.gender || '');
    }, [employeeData?.gender]);

    const handleSave = async () => {
        await updateEmployeeField('gender', selectedGender as 'hombre' | 'mujer' | 'no_definido');
        setIsEditing(false);
    };

    const handleCancel = () => {
        setSelectedGender(employeeData?.gender || '');
        setIsEditing(false);
    };

    const handleEditClick = () => {
        setIsEditing(true);
    };

    const genderDisplay = employeeData?.gender === 'hombre' ? 'Hombre' :
                         employeeData?.gender === 'mujer' ? 'Mujer' :
                         employeeData?.gender === 'no_definido' ? 'No definido' : 'No especificado';

    return (
        <div className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex flex-col">
                <User className="h-5 w-5 text-blue-500 flex-shrink-0" />
            </div>
            <div className="flex-1">
                <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Sexo</p>
                </div>
                {isEditing ? (
                    <div className="flex items-center gap-2 mt-1">
                        <select
                            value={selectedGender}
                            onChange={(e) => setSelectedGender(e.target.value)}
                            className="flex-1 border rounded px-2 py-1 text-sm"
                            autoFocus
                        >
                            <option value="">Seleccione...</option>
                            <option value="hombre">Hombre</option>
                            <option value="mujer">Mujer</option>
                            <option value="no_definido">No definido</option>
                        </select>
                        <button
                            onClick={handleSave}
                            className="text-green-600 hover:text-green-800 text-sm"
                        >
                            ✓
                        </button>
                        <button
                            onClick={handleCancel}
                            className="text-red-600 hover:text-red-800 text-sm"
                        >
                            ✕
                        </button>
                    </div>
                ) : (
                    <div className="flex items-center justify-between mt-1">
                        <p className="font-medium text-gray-900 dark:text-gray-100 break-words">
                            {genderDisplay}
                        </p>
                        <button
                            onClick={handleEditClick}
                            className="ml-2 text-gray-500 hover:text-blue-500 focus:outline-none"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                            </svg>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

// Componente específico para el campo de fecha
const EditableDateField = ({ icon: Icon, label, value, field, employeeData, updateEmployeeField }: {
    icon: React.ElementType,
    label: string,
    value: Date | undefined,
    field: keyof Employee,
    employeeData: Employee | null,
    updateEmployeeField: (field: keyof Employee, value: any) => Promise<void>
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(value);

    useEffect(() => {
        setSelectedDate(value);
    }, [value]);

    const handleSave = async () => {
        await updateEmployeeField(field, selectedDate);
        setIsEditing(false);
    };

    const handleCancel = () => {
        setSelectedDate(value);
        setIsEditing(false);
    };

    const handleEditClick = () => {
        setIsEditing(true);
    };

    const formatDateDisplay = (date: Date | undefined) => {
        if (!date) return 'No especificada';
        if (!(date instanceof Date) || isNaN(date.getTime())) return 'No especificada';
        return format(date, "dd 'de' MMMM, yyyy", { locale: es });
    };

    return (
        <div className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex flex-col">
                <Icon className="h-5 w-5 text-blue-500 flex-shrink-0" />
            </div>
            <div className="flex-1">
                <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
                </div>
                {isEditing ? (
                    <div className="flex items-center gap-2 mt-1">
                        <input
                            type="date"
                            value={selectedDate instanceof Date ? selectedDate.toISOString().split('T')[0] : ''}
                            onChange={(e) => setSelectedDate(e.target.value ? new Date(e.target.value) : undefined)}
                            className="flex-1 border rounded px-2 py-1 text-sm"
                            autoFocus
                        />
                        <button
                            onClick={handleSave}
                            className="text-green-600 hover:text-green-800 text-sm"
                        >
                            ✓
                        </button>
                        <button
                            onClick={handleCancel}
                            className="text-red-600 hover:text-red-800 text-sm"
                        >
                            ✕
                        </button>
                    </div>
                ) : (
                    <div className="flex items-center justify-between mt-1">
                        <p className="font-medium text-gray-900 dark:text-gray-100 break-words">
                            {formatDateDisplay(value)}
                        </p>
                        <button
                            onClick={handleEditClick}
                            className="ml-2 text-gray-500 hover:text-blue-500 focus:outline-none"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                            </svg>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

// Componente para campos no editables
const InfoRow = ({ icon: Icon, label, value }: { icon: React.ElementType, label: string, value: React.ReactNode }) => (
    <div className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow duration-200">
        <Icon className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
        <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="font-medium text-gray-900 dark:text-gray-100 break-words">{value || 'No especificado'}</p>
        </div>
    </div>
);

const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

export function EmployeeDashboard() {
    const { user } = useContext(AuthContext);
    const [employeeData, setEmployeeData] = useState<Employee | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }

        const employeeDocRef = doc(db, 'employees', user.uid);
        const unsubscribe = onSnapshot(employeeDocRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                setEmployeeData({
                    id: docSnap.id,
                    ...data,
                    hireDate: data.hireDate ? (data.hireDate as Timestamp).toDate() : undefined,
                } as Employee);
            }
            setLoading(false);
        }, (error) => {
            console.error("Error fetching employee data: ", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }
    
    if (!employeeData) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>Error</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-destructive">No se pudo cargar tu perfil de empleado. Por favor, contacta con tu administrador.</p>
                </CardContent>
            </Card>
        )
    }
    
    const modalityValue = employeeData.workModality === 'Mixto' 
        ? `${employeeData.workModality} (${employeeData.presencialPercentage || 50}% Presencial / ${employeeData.remotePercentage || 50}% Teletrabajo)`
        : employeeData.workModality;

    const salaryLabel = employeeData.salaryType ? `Salario ${employeeData.salaryType}` : 'Salario Bruto Anual';
    const salaryValue = employeeData.salaryType === 'Según Convenio' 
        ? 'Según Convenio' 
        : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(employeeData.grossAnnualSalary);
    
    const extraPaysValue = employeeData.proratedExtraPays
        ? `Prorrateadas mensualmente (${employeeData.extraPaysConfig || '2 Pagas'})`
        : (employeeData.extraPaysConfig || "2 Pagas (Julio y Diciembre)");


    // Función para actualizar un campo específico del empleado
    const updateEmployeeField = async (field: keyof Employee, value: any) => {
        if (!employeeData?.id) return;

        try {
            const employeeRef = doc(db, 'employees', employeeData.id);
            await updateDoc(employeeRef, { [field]: value });

            // Actualizar el estado local para reflejar el cambio inmediatamente
            setEmployeeData(prev => prev ? { ...prev, [field]: value } : null);
        } catch (error) {
            console.error(`Error updating ${field}:`, error);
            // Mostrar un mensaje de error al usuario
            alert(`No tienes permisos para actualizar este campo o ha ocurrido un error: ${error instanceof Error ? error.message : 'Error desconocido'}`);
        }
    };

    return (
        <div className="space-y-6">
             <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                Bienvenido, {employeeData.name.split(' ')[0]}
                </h1>
                <p className="text-muted-foreground">
                Aquí tienes un resumen de tu información laboral y formación pendiente.
                </p>
            </div>

            <TrainingModule employee={employeeData} />

            <div className="flex justify-center">
                <button
                    onClick={async () => await generateEmployeeDataPDF(employeeData, employeeData.ownerId || "")}
                    className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                    Descargar mis datos en PDF
                </button>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16">
                            <AvatarImage src={user?.photoURL ?? ''} alt={employeeData.name} />
                            <AvatarFallback className="text-xl">{getInitials(employeeData.name)}</AvatarFallback>
                        </Avatar>
                        <div>
                             <CardTitle className="text-2xl">{employeeData.name}</CardTitle>
                             <CardDescription>{employeeData.position}</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6 pt-4">
                    {/* Mensaje de advertencia sobre la importancia de los datos */}
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                        <div className="flex items-start gap-3">
                            <div className="flex-shrink-0">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-yellow-600" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-yellow-800">Advertencia Importante</p>
                                <p className="text-xs text-yellow-700 mt-1">
                                    Revise y verifique sus datos personales, ya que estos pueden afectar a su nómina y funciones dentro de la empresa.
                                    La edición de estos datos es responsabilidad exclusiva del empleado y cada cambio quedará registrado en un log de seguridad
                                    por la plataforma para posibles litigios.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Sección de Datos Personales */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b">
                            <User className="h-5 w-5 text-blue-500" />
                            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Datos Personales</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <InfoRow icon={Mail} label="Correo Electrónico" value={employeeData.email} />
                            <EditableSimpleField
                                icon={Phone}
                                label="Teléfono"
                                value={employeeData.phone}
                                field="phone"
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                            <InfoRow icon={Briefcase} label="Puesto" value={employeeData.position} />
                            <EditableSimpleField
                                icon={BadgeInfo}
                                label="NIF"
                                value={employeeData.nif}
                                field="nif"
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                            <EditableSimpleField
                                icon={Hash}
                                label="Nº Seguridad Social"
                                value={employeeData.socialSecurityNumber}
                                field="socialSecurityNumber"
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                            <EditableSimpleField
                                icon={GraduationCap}
                                label="Nivel Formativo"
                                value={employeeData.educationLevel}
                                field="educationLevel"
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                            <EditableSimpleField
                                icon={Flag}
                                label="Nacionalidad"
                                value={employeeData.nationality}
                                field="nationality"
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                            <EditableSimpleField
                                icon={Globe}
                                label="País Domicilio"
                                value={employeeData.addressCountry}
                                field="addressCountry"
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                            <EditableSimpleField
                                icon={Home}
                                label="Municipio Domicilio"
                                value={employeeData.addressMunicipality}
                                field="addressMunicipality"
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                            <EditableSimpleField
                                icon={MapPin}
                                label="Código Postal"
                                value={employeeData.addressPostalCode}
                                field="addressPostalCode"
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                            <EditableSimpleField
                                icon={Building}
                                label="Dirección Centro Trabajo"
                                value={employeeData.workAddress}
                                field="workAddress"
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                            <EditableDateField
                                icon={CalendarIcon}
                                label="Fecha de Nacimiento"
                                value={employeeData.birthDate}
                                field="birthDate"
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                            <EditableGenderField
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                            <EditableSimpleField
                                icon={Baby}
                                label="Número de Hijos"
                                value={employeeData.numberOfChildren}
                                field="numberOfChildren"
                                employeeData={employeeData}
                                updateEmployeeField={updateEmployeeField}
                            />
                        </div>
                    </div>

                    {/* Sección de Datos del Contrato */}
                    <div className="space-y-4 pt-4 border-t">
                        <div className="flex items-center gap-2 pb-2 border-b">
                            <FileText className="h-5 w-5 text-green-500" />
                            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Datos del Contrato</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <InfoRow icon={Calendar} label="Fecha de Contratación" value={employeeData.hireDate ? format(employeeData.hireDate instanceof Timestamp ? employeeData.hireDate.toDate() : employeeData.hireDate, "dd 'de' MMMM, yyyy", { locale: es }) : 'No especificada'} />
                            <InfoRow icon={Briefcase} label="Tipo de Contrato" value={employeeData.contractType} />
                            <InfoRow icon={FileText} label={salaryLabel} value={salaryValue} />
                            <InfoRow icon={Briefcase} label="Convenio" value={employeeData.convenio || 'Personalizado'} />
                            <InfoRow icon={FileText} label="Modalidad" value={modalityValue} />
                            <InfoRow icon={FileText} label="Frecuencia de Pago" value={employeeData.paymentFrequency} />
                            <InfoRow icon={Clock} label="Horas Semanales" value={employeeData.weeklyHours ? `${employeeData.weeklyHours} horas` : 'No especificado'} />
                            <InfoRow icon={Clock} label="Jornada Anual" value={employeeData.annualHours ? `${employeeData.annualHours} horas` : 'No especificada'} />
                            <InfoRow icon={Calendar} label="Días de Vacaciones Anuales" value={employeeData.vacationDays || 23} />
                            <InfoRow icon={Coins} label="Pagas Extra" value={extraPaysValue} />
                            <InfoRow icon={Briefcase} label="Categoría Profesional" value={employeeData.professionalGroup || 'No especificado'} />
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

    
