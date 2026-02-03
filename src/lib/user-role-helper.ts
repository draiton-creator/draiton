import { doc, getDoc, updateDoc, serverTimestamp, collection, query, where, getDocs, type DocumentData } from 'firebase/firestore';
import { db } from './firebase/config';

// Mapa de planes pendientes a roles
const PLAN_PENDING_TO_ROLE: Record<string, string> = {
  'pro_mensual': 'pro',
  'pro_anual': 'pro',
  'empresa_mensual': 'empresa',
  'empresa_anual': 'empresa',
  'free': 'free'
};

/**
 * Actualiza el rol de un usuario basado en su plan pendiente
 * @param userId ID del usuario
 */
export async function updateUserRoleFromPendingPlan(userId: string) {
  try {
    const userDocRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userDocRef);

    if (!userDoc.exists()) {
      console.error(`Usuario no encontrado: ${userId}`);
      return false;
    }

    const userData = userDoc.data();
    const planPending = userData.planPending;

    if (!planPending) {
      // No hay plan pendiente, no hacer nada
      return true;
    }

    // Convertir el plan pendiente al rol correspondiente
    const role = PLAN_PENDING_TO_ROLE[planPending];
    
    if (!role) {
      console.error(`Rol desconocido para plan pendiente: ${planPending}`);
      return false;
    }

    // Actualizar el rol del usuario y eliminar el campo planPending
    await updateDoc(userDocRef, {
      role: role,
      planPending: null,
      updatedAt: serverTimestamp()
    });

    console.log(`✅ Rol actualizado para usuario ${userId}: ${role}`);
    return true;
  } catch (error) {
    console.error('Error actualizando rol de usuario desde plan pendiente:', error);
    return false;
  }
}

/**
 * Busca usuarios con plan pendiente y actualiza sus roles
 */
export async function updateAllPendingUserRoles() {
  try {
    // Consulta para encontrar usuarios con planPending definido
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('planPending', '!=', null));
    
    const querySnapshot = await getDocs(q);
    
    const updatePromises = querySnapshot.docs.map(async (doc) => {
      const userData = doc.data() as DocumentData;
      const userId = userData.uid || doc.id;
      
      return updateUserRoleFromPendingPlan(userId);
    });
    
    const results = await Promise.allSettled(updatePromises);
    
    const successfulUpdates = results.filter(result => result.status === 'fulfilled' && result.value).length;
    const failedUpdates = results.filter(result => result.status === 'rejected' || (result.status === 'fulfilled' && !result.value)).length;
    
    console.log(`✅ Actualizados ${successfulUpdates} usuarios. Fallidos: ${failedUpdates}`);
    
    return {
      successful: successfulUpdates,
      failed: failedUpdates
    };
  } catch (error) {
    console.error('Error actualizando roles de usuarios pendientes:', error);
    return {
      successful: 0,
      failed: 0
    };
  }
}