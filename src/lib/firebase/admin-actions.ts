
'use server';

import { getAuth } from 'firebase/auth';
import { doc, updateDoc, deleteDoc, collection, addDoc, serverTimestamp, writeBatch, getDoc, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from './config';
import { nanoid } from 'nanoid';
import { cookies } from 'next/headers';
import { createEmployeeSchema } from './schemas';
import { admin, adminDb } from '../firebase-admin'; // Importar el módulo firebase-admin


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
    const userDocRef = doc(db, 'users', uid);
    // This is not a real admin action, so we use updateDoc
    // which respects security rules. In a real app, this would use
    // the Admin SDK on a secure backend environment.
    await updateDoc(userDocRef, data);
}


/**
 * Actualiza el rol de un usuario en Firestore.
 * @param uid - El ID del usuario a actualizar.
 * @param newRole - El nuevo rol a asignar ('free', 'pro', 'admin', 'empresa', 'employee').
 */
export async function updateUserRole(uid: string, newRole: 'free' | 'pro' | 'admin' | 'empresa' | 'employee'): Promise<void> {
  if (!uid) {
    throw new Error("Se requiere el ID del usuario.");
  }
  const userDocRef = doc(db, 'users', uid);
  // This is not a real admin action. In a real app, this would use
  // the Admin SDK on a secure backend environment.
  await updateDoc(userDocRef, { role: newRole });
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
    proratedExtraPays, extraPaysConfig, salaryType, convenio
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
      courtesyMargin: 10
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
        const employeeRef = doc(db, 'employees', employeeId);
        const userRef = doc(db, 'users', employeeId);
        
        const { name, email, ...employeeSpecificData } = updatedData;

        const batch = writeBatch(db);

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

  // In a real production environment, this would use Firebase Admin SDK to update the user's password
  // For this implementation, we just return the temporary password for manual assignment
  console.log(`Temporary password generated for employee ${employeeId}: ${tempPassword}`);

  return {
    success: true,
    tempPassword: tempPassword,
    error: undefined
  };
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
  const userDocRef = doc(db, 'users', uid);
  await deleteDoc(userDocRef);
}
