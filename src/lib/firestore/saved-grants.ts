import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

export interface SavedGrant {
  id: string;
  ownerId: string;
  
  // Datos de la ayuda
  title: string;
  summary: string;
  sourceLink: string;
  type: 'grant' | 'tender' | 'loan' | 'tax_benefit';
  source: 'bdns' | 'placsp' | 'ted' | 'regional' | 'local' | 'other';
  
  // Metadatos de seguimiento
  status: 'to_review' | 'preparing' | 'submitted' | 'under_evaluation' | 'approved' | 'rejected';
  tags: string[];
  notes: string;
  
  // Fechas importantes
  deadline?: Date;
  savedAt: Date;
  updatedAt: Date;
  
  // Datos adicionales para licitaciones
  budget?: number;
  cpvCodes?: string[];
}

export interface NewSavedGrant {
  ownerId: string;
  title: string;
  summary: string;
  sourceLink: string;
  type: 'grant' | 'tender' | 'loan' | 'tax_benefit';
  source: 'bdns' | 'placsp' | 'ted' | 'regional' | 'local' | 'other';
  status?: 'to_review' | 'preparing' | 'submitted' | 'under_evaluation' | 'approved' | 'rejected';
  tags?: string[];
  notes?: string;
  deadline?: Date;
  budget?: number;
  cpvCodes?: string[];
}

// Guardar una nueva ayuda
export async function saveGrant(grantData: NewSavedGrant): Promise<string> {
  try {
    const grantRef = await addDoc(collection(db, 'savedGrants'), {
      ...grantData,
      savedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return grantRef.id;
  } catch (error) {
    console.error('Error saving grant:', error);
    throw error;
  }
}

// Actualizar el estado de una ayuda
export async function updateGrantStatus(grantId: string, status: SavedGrant['status']): Promise<void> {
  try {
    const grantRef = doc(db, 'savedGrants', grantId);
    await updateDoc(grantRef, {
      status,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating grant status:', error);
    throw error;
  }
}

// Añadir etiqueta a una ayuda
export async function addTagToGrant(grantId: string, tag: string): Promise<void> {
  try {
    const grantRef = doc(db, 'savedGrants', grantId);
    const grantSnap = await getDoc(grantRef);
    
    if (grantSnap.exists()) {
      const currentTags = grantSnap.data().tags || [];
      if (!currentTags.includes(tag)) {
        const updatedTags = [...currentTags, tag];
        await updateDoc(grantRef, {
          tags: updatedTags,
          updatedAt: serverTimestamp()
        });
      }
    }
  } catch (error) {
    console.error('Error adding tag to grant:', error);
    throw error;
  }
}

// Eliminar una ayuda
export async function deleteGrant(grantId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const grantRef = doc(db, 'savedGrants', grantId);
    await deleteDoc(grantRef);
    return { success: true };
  } catch (error) {
    console.error('Error deleting grant:', error);
    return { success: false, error: (error as Error).message };
  }
}

// Obtener ayudas por usuario
export async function getGrantsByUser(userId: string, filters?: Partial<SavedGrant>): Promise<SavedGrant[]> {
  try {
    let q = query(
      collection(db, 'savedGrants'),
      where('ownerId', '==', userId),
      orderBy('savedAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    const grants: SavedGrant[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      grants.push({
        id: doc.id,
        ...data,
        savedAt: data.savedAt instanceof Timestamp ? data.savedAt.toDate() : data.savedAt,
        updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : data.updatedAt,
        deadline: data.deadline instanceof Timestamp ? data.deadline.toDate() : data.deadline
      } as SavedGrant);
    });

    return grants;
  } catch (error) {
    console.error('Error getting grants by user:', error);
    throw error;
  }
}

// Verificar si una ayuda ya está guardada por el usuario
export async function isGrantSavedByUser(userId: string, sourceLink: string): Promise<boolean> {
  try {
    const q = query(
      collection(db, 'savedGrants'),
      where('ownerId', '==', userId),
      where('sourceLink', '==', sourceLink)
    );

    const querySnapshot = await getDocs(q);
    return !querySnapshot.empty;
  } catch (error) {
    console.error('Error checking if grant is saved:', error);
    throw error;
  }
}

// Verificar si una ayuda está guardada (devuelve tanto el ID como si está guardada)
export async function isGrantSaved(userId: string, sourceLink: string): Promise<{ saved: boolean; grantId?: string }> {
  try {
    const q = query(
      collection(db, 'savedGrants'),
      where('ownerId', '==', userId),
      where('sourceLink', '==', sourceLink)
    );

    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return { saved: true, grantId: doc.id };
    }
    return { saved: false };
  } catch (error) {
    console.error('Error checking if grant is saved:', error);
    throw error;
  }
}