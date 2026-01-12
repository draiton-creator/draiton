import { NextRequest } from 'next/server';
import { createEmployeeUser } from '@/lib/firebase/admin-actions';
import { adminDb } from '@/lib/firebase-admin';
import { getAuth } from 'firebase-admin/auth';

export async function POST(request: NextRequest) {
  try {
    // Verificar autenticación
    const token = request.headers.get('authorization')?.split('Bearer ')[1];
    
    if (!token) {
      return Response.json({ error: 'No se proporcionó token de autenticación' }, { status: 401 });
    }

    // Verificar el token con Firebase Admin
    let decodedToken;
    try {
      decodedToken = await getAuth().verifyIdToken(token);
    } catch (error) {
      return Response.json({ error: 'Token inválido' }, { status: 401 });
    }

    // Verificar que el usuario es de tipo empresa
    const userRef = adminDb.collection('users').doc(decodedToken.uid);
    const userSnap = await userRef.get();
    
    if (!userSnap.exists || userSnap.data()?.role !== 'empresa') {
      return Response.json({ error: 'Permiso denegado. Solo los usuarios de tipo "empresa" pueden crear empleados.' }, { status: 403 });
    }

    const data = await request.json();
    
    // Validar campos requeridos
    const requiredFields = ['email', 'name', 'position', 'professionalGroup', 'nif', 'socialSecurityNumber', 'contractType', 'workModality'];
    for (const field of requiredFields) {
      if (!data[field]) {
        return Response.json({ error: `Campo requerido faltante: ${field}` }, { status: 400 });
      }
    }

    // Llamar a la función de creación de empleado
    const result = await createEmployeeUser({
      email: data.email,
      name: data.name,
      phone: data.phone,
      ownerId: decodedToken.uid, // Usar el ID del usuario autenticado
      position: data.position,
      professionalGroup: data.professionalGroup,
      nif: data.nif,
      socialSecurityNumber: data.socialSecurityNumber,
      contractType: data.contractType,
      workModality: data.workModality,
      weeklyHours: parseInt(data.weeklyHours, 10) || 40,
      annualHours: parseInt(data.annualHours, 10) || 1710,
      vacationDays: parseInt(data.vacationDays, 10) || 23,
      grossAnnualSalary: parseFloat(data.grossAnnualSalary) || 0,
      hireDate: data.hireDate ? new Date(data.hireDate) : undefined,
      paymentFrequency: data.paymentFrequency || 'Mensual',
      proratedExtraPays: data.proratedExtraPays ?? true,
      extraPaysConfig: data.extraPaysConfig || '2 Pagas (Julio y Diciembre)',
      salaryType: data.salaryType || 'Bruto Anual',
      convenio: data.convenio || 'Personalizado',
    });

    return Response.json(result);
  } catch (error: any) {
    console.error('Error en la API de creación de empleado:', error);
    return Response.json({ 
      error: error.message || 'Error interno del servidor' 
    }, { status: 500 });
  }
}