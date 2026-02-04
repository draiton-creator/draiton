/*
 * ARCHIVO COMENTADO PARA IMPLEMENTACIÓN DE EXTENSIÓN DE FIREBASE
 * Mantenido como respaldo durante la implementación de la extensión "Run Payments with Stripe"
 *
 * Código original:
 */

import Stripe from 'stripe';

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing STRIPE_SECRET_KEY');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2025-11-17.clover' as any, // Cast to any to avoid type complaints if local types vary
  typescript: true,
});

export const PRICE_ROLE_MAP: Record<string, string> = {
  'price_1Sx4fNRWtfCfSyvbZx9f4T1w': 'pro',      // Plan Pro (Autónomo) mensual - PRODUCCIÓN
  'price_1Sx4d4RWtfCfSyvbdmfdAvsc': 'pro',      // Plan Pro (Autónomo) anual - PRODUCCIÓN
  'price_1Sx4udRWtfCfSyvbZydS0Ns0': 'empresa',  // Plan empresa mensual - PRODUCCIÓN
  'price_1Sx4tSRWtfCfSyvbElsMT7ZB': 'empresa',  // Plan empresa anual - PRODUCCIÓN
};

// Archivo temporalmente vacío durante la transición a la extensión de Firebase
