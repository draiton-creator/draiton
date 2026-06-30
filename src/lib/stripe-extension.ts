import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase/config';

/**
 * Crea una sesión de checkout para un usuario
 * @param userId ID del usuario
 * @param priceId ID del precio en Stripe
 * @param successUrl URL a la que redirigir tras éxito
 * @param cancelUrl URL a la que redirigir tras cancelación
 */
export async function createCheckoutSession(
  userId: string,
  priceId: string,
  successUrl: string,
  cancelUrl: string
) {
  try {
    // Crear un documento en la colección 'customers/{userId}/checkout_sessions'
    const checkoutSessionRef = doc(
      db,
      `customers/${userId}/checkout_sessions`,
      Date.now().toString()
    );

    await setDoc(checkoutSessionRef, {
      price: priceId,
      success_url: successUrl,
      cancel_url: cancelUrl,
      automatic_tax: { enabled: true },
      allow_promotion_codes: true,
      metadata: {
        userId: userId,
      },
    });

    // Esperar a que la extensión procese la solicitud y actualice el documento
    // con la URL de checkout
    let attempts = 0;
    const maxAttempts = 30; // 30 segundos máximo de espera
    
    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const sessionSnapshot = await getDoc(checkoutSessionRef);
      const sessionData = sessionSnapshot.data();
      
      if (sessionData?.url) {
        // Redirigir al usuario a la URL de checkout
        window.location.assign(sessionData.url);
        return { url: sessionData.url };
      }
      
      if (sessionData?.error) {
        console.log('[stripe-extension] sessionData completo:', sessionData);
        throw new Error(`Error en checkout: ${sessionData.error?.message || JSON.stringify(sessionData.error)}`);
      }
      
      attempts++;
    }
    
    throw new Error('Tiempo de espera agotado para la creación de la sesión de checkout');
  } catch (error) {
    console.error('Error creando sesión de checkout:', error);
    throw error;
  }
}

/**
 * Crea un enlace al portal de cliente de Stripe
 * @param userId ID del usuario
 * @param returnUrl URL a la que regresar desde el portal
 */
export async function createPortalLink(userId: string, returnUrl: string) {
  try {
    // Crear un documento en la colección 'customers/{userId}/portal_links'
    const portalLinkRef = doc(
      db,
      `customers/${userId}/portal_links`,
      Date.now().toString()
    );

    await setDoc(portalLinkRef, {
      return_url: returnUrl,
    });

    // Esperar a que la extensión procese la solicitud
    let attempts = 0;
    const maxAttempts = 30; // 30 segundos máximo de espera
    
    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const linkSnapshot = await getDoc(portalLinkRef);
      const linkData = linkSnapshot.data();
      
      if (linkData?.url) {
        return { url: linkData.url };
      }
      
      if (linkData?.error) {
        throw new Error(`Error en portal link: ${linkData.error}`);
      }
      
      attempts++;
    }
    
    throw new Error('Tiempo de espera agotado para la creación del enlace al portal');
  } catch (error) {
    console.error('Error creando enlace al portal:', error);
    throw error;
  }
}

/**
 * Obtiene la información de suscripción de un usuario
 * @param userId ID del usuario
 */
export async function getUserSubscription(userId: string) {
  try {
    // La extensión almacena las suscripciones en 'customers/{userId}/subscriptions'
    const subscriptionsRef = doc(db, `customers/${userId}`);
    const userDoc = await getDoc(subscriptionsRef);
    
    if (userDoc.exists()) {
      return userDoc.data();
    }
    
    return null;
  } catch (error) {
    console.error('Error obteniendo suscripción del usuario:', error);
    throw error;
  }
}