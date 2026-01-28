
'use server';

import { adminDb, admin } from '@/lib/firebase-admin'; // Importar el módulo firebase-admin
import { nanoid } from 'nanoid';
import { cookies } from 'next/headers';
import { createEmployeeSchema } from './schemas';



type UserUpdateData = {
  displayName: string;
  email: string;
  role: 'free' | 'pro' | 'admin' | 'empresa' | 'employee';
}

/**
 * Actualiza los datos de un usuario en Firestore.
 * @param uid - El ID del usuario a actualizar.
 * @param data - Los nuevos datos del usuario.
 */
export async function updateUser(uid: string, data: UserUpdateData): Promise<void> {
  if (!uid) {
    throw new Error("Se requiere el ID del usuario.");
  }
  const userDocRef = adminDb.collection('users').doc(uid);
  // This is not a real admin action, so we use updateDoc
  // which respects security rules. In a real app, this would use
  // the Admin SDK on a secure backend environment.
  await userDocRef.update(data);
}


/**
 * Actualiza el rol de un usuario en Firestore y establece los custom claims correspondientes.
 * @param uid - El ID del usuario a actualizar.
 * @param newRole - El nuevo rol a asignar ('free', 'pro', 'admin', 'empresa', 'employee').
 */
export async function updateUserRole(uid: string, newRole: 'free' | 'pro' | 'admin' | 'empresa' | 'employee'): Promise<void> {
  if (!uid) {
    throw new Error("Se requiere el ID del usuario.");
  }
  const userDocRef = adminDb.collection('users').doc(uid);
  await userDocRef.update({ role: newRole });

  // Establecer custom claim para admins
  if (newRole === 'admin') {
    await admin.auth().setCustomUserClaims(uid, { admin: true });
    console.log(`Custom claim 'admin' establecido para usuario ${uid}`);
  } else {
    // Remover el claim si ya no es admin
    try {
      const currentUser = await admin.auth().getUser(uid);
      const currentClaims = currentUser.customClaims || {};
      if (currentClaims.admin) {
        await admin.auth().setCustomUserClaims(uid, { admin: false });
        console.log(`Custom claim 'admin' removido para usuario ${uid}`);
      }
    } catch (error) {
      console.error(`Error al actualizar custom claims para ${uid}:`, error);
    }
  }
}

/**
 * Checks if a company has reached the maximum number of employees (5) using the Admin SDK.
 */
export async function checkEmployeeLimit(ownerId: string): Promise<{ withinLimit: boolean; count: number; max: number }> {
  const employeesQuery = adminDb.collection('employees').where('ownerId', '==', ownerId);
  const snapshot = await employeesQuery.get();
  const count = snapshot.size;
  const max = 5;

  return {
    withinLimit: count < max,
    count,
    max
  };
}

/**
 * Creates a new employee user in Firebase Auth and Firestore.
 */
export async function createEmployeeUser(employeeData: {
  email: string;
  name: string;
  phone?: string;
  ownerId: string;
  position: string;
  professionalGroup: string;
  nif: string;
  socialSecurityNumber: string;
  contractType: string;
  workModality: string;
  weeklyHours: number;
  annualHours: number;
  vacationDays: number;
  grossAnnualSalary: number;
  hireDate?: Date;
  paymentFrequency: string;
  proratedExtraPays: boolean;
  extraPaysConfig: string;
  salaryType: string;
  convenio: string;
  // Nuevos campos
  birthDate?: Date;
  nationality?: string;
  educationLevel?: string;
  addressMunicipality?: string;
  addressPostalCode?: string;
  addressCountry?: string;
  workAddress?: string;
}): Promise<{ uid?: string; tempPassword?: string; message: string; error?: boolean }> {
  const validatedData = createEmployeeSchema.safeParse(employeeData);

  if (!validatedData.success) {
    // Une todos los errores en un solo string para un feedback claro.
    const errorMessages = validatedData.error.errors.map(e => e.message).join(', ');
    throw new Error(`Datos de empleado no válidos: ${errorMessages}`);
  }

  const {
    email, name, phone, ownerId, position, professionalGroup, nif,
    socialSecurityNumber, contractType, workModality, weeklyHours, annualHours,
    vacationDays, grossAnnualSalary, hireDate, paymentFrequency,
    proratedExtraPays, extraPaysConfig, salaryType, convenio,
    // Nuevos campos
    birthDate, nationality, educationLevel, addressMunicipality, addressPostalCode,
    addressCountry, workAddress
  } = validatedData.data;

  // Authorize the caller using the Admin SDK
  const callerRef = adminDb.collection('users').doc(ownerId);
  const callerSnap = await callerRef.get();

  if (!callerSnap.exists || callerSnap.data()?.role !== 'empresa') {
    throw new Error('Permiso denegado. Solo los usuarios de tipo "empresa" pueden crear empleados.');
  }

  // Check if the company has reached the employee limit
  const limitCheck = await checkEmployeeLimit(ownerId);
  if (!limitCheck.withinLimit) {
    throw new Error(`Límite de empleados alcanzado. Máximo permitido: ${limitCheck.max}. Actual: ${limitCheck.count}`);
  }

  // Generate a random temporary password
  const tempPassword = nanoid(12);

  // Generate employee portal ID
  const employeePortalId = nanoid(12);

  let employeeAuthUid: string;
  try {
    // Create user in Firebase Authentication
    const userRecord = await admin.auth().createUser({
      email: email,
      password: tempPassword, // Use the generated temporary password
      displayName: name,
    });
    employeeAuthUid = userRecord.uid;
  } catch (authError: any) {
    if (authError.code === 'auth/email-already-exists') {
      throw new Error('El correo electrónico ya está en uso por otra cuenta.');
    }
    console.error("Error creating Firebase Auth user:", authError);
    throw new Error(`No se pudo crear el usuario de autenticación: ${authError.message}`);
  }

  try {
    // Create both user and employee documents in a batch transaction using the Admin SDK
    const userRef = adminDb.collection('users').doc(employeeAuthUid);
    const employeeRef = adminDb.collection('employees').doc(employeeAuthUid);

    const batch = adminDb.batch();

    // Create user document in Firestore
    batch.set(userRef, {
      uid: employeeAuthUid,
      email,
      displayName: name,
      role: 'employee',
      companyOwnerId: ownerId, // Link to the company owner
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      providerData: [{ providerId: 'password', uid: employeeAuthUid, displayName: name, email }]
    });

    // Create employee document with all the required fields
    batch.set(employeeRef, {
      id: employeeAuthUid,
      userId: employeeAuthUid, // Reference to the user document
      ownerId, // The company owner who created this employee
      name,
      email,
      phone,
      position,
      professionalGroup,
      nif,
      socialSecurityNumber,
      contractType,
      workModality,
      weeklyHours,
      annualHours,
      vacationDays,
      grossAnnualSalary,
      paymentFrequency,
      salaryType,
      convenio,
      proratedExtraPays,
      extraPaysConfig,
      hireDate,
      employeePortalActive: true,
      employeePortalId,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      // Initialize work schedule with default values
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
      courtesyMargin: 10,
      // Nuevos campos
      birthDate,
      nationality,
      educationLevel,
      addressMunicipality,
      addressPostalCode,
      addressCountry,
      workAddress
    });

    await batch.commit();

    return {
      uid: employeeAuthUid,
      tempPassword,
      message: `Se ha creado una cuenta para ${name} con correo ${email}. La contraseña temporal es: ${tempPassword}. El empleado puede acceder a su portal con este enlace: /portal-empleado/${employeePortalId}`
    };
  } catch (error) {
    console.error("Error creating employee documents in Firestore:", error);
    // If Firestore documents creation fails, attempt to delete the Auth user to prevent orphans
    if (employeeAuthUid) {
      try {
        await admin.auth().deleteUser(employeeAuthUid);
        console.warn(`Cleaned up Firebase Auth user ${employeeAuthUid} due to Firestore error.`);
      } catch (cleanupError) {
        console.error(`Failed to clean up Firebase Auth user ${employeeAuthUid}:`, cleanupError);
      }
    }
    throw new Error(`No se pudo crear el empleado: ${(error as Error).message}`);
  }
}


export async function updateEmployeeAction(employeeId: string, updatedData: any): Promise<{ success: boolean; error?: string }> {
  try {
    const employeeRef = adminDb.collection('employees').doc(employeeId);
    const userRef = adminDb.collection('users').doc(employeeId);

    const { name, email, ...employeeSpecificData } = updatedData;

    const batch = adminDb.batch();

    batch.update(employeeRef, employeeSpecificData);

    if (name || email) {
      const userUpdatePayload: { [key: string]: any } = {};
      if (name) userUpdatePayload.displayName = name;
      if (email) userUpdatePayload.email = email;
      batch.update(userRef, userUpdatePayload);
    }

    await batch.commit();

    // Updating Auth user properties (like email, displayName, password) from a server action
    // without the Admin SDK is not directly possible. This would require a callable function
    // or a more complex auth flow. For now, we only update Firestore.

    return { success: true };

  } catch (error: any) {
    console.error("Error al actualizar empleado:", error);
    return { success: false, error: 'No se pudo actualizar el empleado en el servidor.' };
  }
}


/**
 * Generates and assigns a temporary password to an employee
 * In a real production environment, this would use Firebase Admin SDK to update the user's password,
 * but in this environment we return the temporary password for manual assignment.
 */
export async function assignTemporaryPasswordToEmployee(employeeId: string): Promise<{ success: boolean; tempPassword?: string; error?: string }> {
  if (!employeeId) {
    return { success: false, error: 'Se requiere el ID del empleado.' };
  }

  // Generate a new temporary password
  const tempPassword = nanoid(12);

  try {
    // Actualizar la contraseña en Firebase Authentication usando el SDK de admin
    await admin.auth().updateUser(employeeId, {
      password: tempPassword,
    });

    console.log(`Contraseña temporal actualizada exitosamente para el empleado ${employeeId}`);

    return {
      success: true,
      tempPassword: tempPassword,
      error: undefined
    };
  } catch (error: any) {
    console.error("Error al asignar contraseña temporal:", error);
    return {
      success: false,
      error: `No se pudo actualizar la contraseña: ${error.message}`
    };
  }
}

/**
 * Sincroniza los custom claims de todos los usuarios admin existentes.
 * Esta función debe ejecutarse una vez para sincronizar usuarios admin que fueron creados
 * antes de que se implementara el sistema de custom claims.
 * @returns Objeto con el número de usuarios sincronizados y errores
 */
export async function syncAdminCustomClaims(): Promise<{ synced: number; errors: number }> {
  const adminUsersSnapshot = await adminDb.collection('users')
    .where('role', '==', 'admin')
    .get();

  let synced = 0;
  let errors = 0;

  for (const doc of adminUsersSnapshot.docs) {
    try {
      await admin.auth().setCustomUserClaims(doc.id, { admin: true });
      console.log(`Custom claim sincronizado para admin: ${doc.id}`);
      synced++;
    } catch (error) {
      console.error(`Error sincronizando claims para ${doc.id}:`, error);
      errors++;
    }
  }

  return { synced, errors };
}

/**
 * Deletes a user document from Firestore.
 * This action does NOT delete the Firebase Auth user.
 * @deprecated Use `deleteUserAndDataAction` from `auth-actions.ts` for full deletion.
 */
export async function deleteUser(uid: string): Promise<void> {
  if (!uid) {
    throw new Error("Se requiere el ID del usuario.");
  }
  console.warn("`deleteUser` is deprecated. It only deletes the Firestore user document. Use `deleteUserAndDataAction` for complete user deletion.");
  const userDocRef = adminDb.collection('users').doc(uid);
  await userDocRef.delete();
}
