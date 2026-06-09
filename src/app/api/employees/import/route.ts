import { NextRequest } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { adminDb } from '@/lib/firebase-admin';
import { nanoid } from 'nanoid';
import { createEmployeeSchema } from '@/lib/firebase/schemas';

// Función para parsear archivos CSV
async function parseCSV(content: string): Promise<any[]> {
  const lines = content.split('\n');
  const headers = lines[0].split(',').map(header => header.trim());

  const result = [];
  for (let i = 1; i < lines.length; i++) {
    const currentLine = lines[i].split(',');
    if (currentLine.length === headers.length) {
      const obj: any = {};
      for (let j = 0; j < headers.length; j++) {
        obj[headers[j]] = currentLine[j].trim();
      }
      result.push(obj);
    }
  }
  return result;
}

// Función para validar y transformar los datos de empleado
function validateAndTransformEmployee(data: any) {
  // Mapear posibles nombres de campos a los campos estándar
  const transformedData = {
    name: data.nombre || data.Nombre || data.name || data.Name || '',
    email: data.email || data.Email || data.correo || data.Correo || '',
    phone: data.telefono || data.Telefono || data.phone || data.Phone || '',
    position: data.puesto || data.Puesto || data.position || data.Position || '',
    professionalGroup: data.categoria || data.Categoria || data.professionalGroup || data.ProfessionalGroup || '',
    nif: data.nif || data.NIF || data.dni || data.DNI || data.nie || data.NIE || '',
    socialSecurityNumber: data.seguridad_social || data.SeguridadSocial || data.socialSecurityNumber || data.SocialSecurityNumber || '',
    contractType: data.tipo_contrato || data.TipoContrato || data.contractType || data.ContractType || 'Temporal',
    workModality: data.modalidad_trabajo || data.ModalidadTrabajo || data.workModality || data.WorkModality || 'Presencial',
    weeklyHours: parseInt(data.horas_semanales || data.HorasSemanales || data.weeklyHours || data.WeeklyHours || '40', 10),
    annualHours: parseInt(data.horas_anuales || data.HorasAnuales || data.annualHours || data.AnnualHours || '1710', 10),
    vacationDays: parseInt(data.dias_vacaciones || data.DiasVacaciones || data.vacationDays || data.VacationDays || '23', 10),
    grossAnnualSalary: parseFloat(data.salario_anual || data.SalarioAnual || data.grossAnnualSalary || data.GrossAnnualSalary || '0'),
    paymentFrequency: data.frecuencia_pago || data.FrecuenciaPago || data.paymentFrequency || data.PaymentFrequency || 'Mensual',
    salaryType: data.tipo_salario || data.TipoSalario || data.salaryType || data.SalaryType || 'Bruto Anual',
    convenio: data.convenio || data.Convenio || 'Personalizado',
    proratedExtraPays: data.prorratear_pagas || data.ProrratearPagas || data.proratedExtraPays || data.ProratedExtraPays || true,
    extraPaysConfig: data.config_pagas_extra || data.ConfigPagasExtra || data.extraPaysConfig || data.ExtraPaysConfig || '2 Pagas (Julio y Diciembre)',
    nationality: data.nacionalidad || data.Nacionalidad || '',
    educationLevel: data.nivel_formativo || data.NivelFormativo || '',
    addressMunicipality: data.municipio_domicilio || data.MunicipioDomicilio || '',
    addressPostalCode: data.codigo_postal || data.CodigoPostal || '',
    addressCountry: data.pais_domicilio || data.PaisDomicilio || '',
    workAddress: data.direccion_trabajo || data.DireccionTrabajo || '',
  };

  // Validar los datos transformados
  const validatedData = createEmployeeSchema.safeParse(transformedData);
  if (!validatedData.success) {
    const errorMessages = validatedData.error.errors.map(e => e.message).join(', ');
    throw new Error(`Datos inválidos para empleado: ${errorMessages}`);
  }

  return validatedData.data;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const fileType = formData.get('fileType') as string;
    const token = request.headers.get('authorization')?.replace('Bearer ', '');

    if (!file) {
      return Response.json({ error: 'No se proporcionó ningún archivo' }, { status: 400 });
    }

    if (!token) {
      return Response.json({ error: 'No se proporcionó token de autorización' }, { status: 401 });
    }

    // Verificar el token de autenticación
    let decodedToken;
    try {
      decodedToken = await getAuth().verifyIdToken(token);
    } catch (error) {
      return Response.json({ error: 'Token de autenticación inválido' }, { status: 401 });
    }

    const userId = decodedToken.uid;

    // Verificar que el usuario tenga permisos para crear empleados
    const userDoc = await adminDb.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return Response.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    const userData = userDoc.data();
    if (!userData) {
      return Response.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }
    if (userData.role !== 'empresa') {
      return Response.json({ error: 'Permisos insuficientes para importar empleados' }, { status: 403 });
    }

    const ownerId = userData.companyOwnerId || userId; // Usar companyOwnerId si existe, si no, el propio userId

    // Leer el contenido del archivo
    const buffer = await file.arrayBuffer();
    const decoder = new TextDecoder('utf-8');
    const content = decoder.decode(buffer);

    let employeesData: any[] = [];

    if (fileType === 'csv') {
      employeesData = await parseCSV(content);
    } else if (fileType === 'excel' || fileType === 'pdf') {
      // Para Excel y PDF, simplemente indicamos que aún no están implementados
      // En una implementación completa, aquí se procesarían estos formatos
      return Response.json({
        error: `La importación desde ${fileType.toUpperCase()} aún no está implementada.
                Por favor, utilice el formato CSV para importar empleados.`
      }, { status: 501 });
    } else {
      return Response.json({ error: 'Tipo de archivo no soportado' }, { status: 400 });
    }

    // Validar y transformar los datos de cada empleado
    const validEmployees = [];
    for (const empData of employeesData) {
      try {
        const validatedEmp = validateAndTransformEmployee(empData);
        validEmployees.push(validatedEmp);
      } catch (validationError: any) {
        return Response.json({
          error: `Error validando empleado en fila ${validEmployees.length + 1}: ${validationError.message}`
        }, { status: 400 });
      }
    }

    // Crear los empleados en la base de datos
    const importedCount = validEmployees.length;
    for (const employee of validEmployees) {
      // Generar un ID único para el empleado
      const employeeId = nanoid(16);

      // Crear el documento del empleado
      await adminDb.collection('employees').doc(employeeId).set({
        id: employeeId,
        userId: employeeId, // Referencia al documento de usuario
        ownerId, // El propietario de la empresa que creó este empleado
        name: employee.name,
        email: employee.email,
        phone: employee.phone,
        position: employee.position,
        professionalGroup: employee.professionalGroup,
        nif: employee.nif,
        socialSecurityNumber: employee.socialSecurityNumber,
        contractType: employee.contractType,
        workModality: employee.workModality,
        weeklyHours: employee.weeklyHours,
        annualHours: employee.annualHours,
        vacationDays: employee.vacationDays,
        grossAnnualSalary: employee.grossAnnualSalary,
        paymentFrequency: employee.paymentFrequency,
        salaryType: employee.salaryType,
        convenio: employee.convenio,
        proratedExtraPays: employee.proratedExtraPays,
        extraPaysConfig: employee.extraPaysConfig,
        employeePortalActive: true,
        employeePortalId: nanoid(12),
        createdAt: new Date(),
        // Campos adicionales
        nationality: employee.nationality,
        educationLevel: employee.educationLevel,
        addressMunicipality: employee.addressMunicipality,
        addressPostalCode: employee.addressPostalCode,
        addressCountry: employee.addressCountry,
        workAddress: employee.workAddress,
        // Inicializar horario de trabajo con valores predeterminados
        workSchedule: {
          monday: { type: 'continua', timeSlots: [{ start: '09:00', end: '17:00' }] },
          tuesday: { type: 'continua', timeSlots: [{ start: '09:00', end: '17:00' }] },
          wednesday: { type: 'continua', timeSlots: [{ start: '09:00', end: '17:00' }] },
          thursday: { type: 'continua', timeSlots: [{ start: '09:00', end: '17:00' }] },
          friday: { type: 'continua', timeSlots: [{ start: '09:00', end: '17:00' }] },
          saturday: { type: 'no-laboral', timeSlots: [] },
          sunday: { type: 'no-laboral', timeSlots: [] }
        },
        strictSchedule: true,
        courtesyMargin: 10
      });
    }

    return Response.json({
      message: 'Importación completada exitosamente',
      importedCount
    });
  } catch (error: any) {
    console.error('Error al importar empleados:', error);
    return Response.json({
      error: error.message || 'Error interno al importar empleados'
    }, { status: 500 });
  }
} 
