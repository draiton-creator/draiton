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
  'price_1SpsmnEt7E3y0JCwCVMzQRw9': 'pro',      // Plan Pro (Autónomo) mensual - TEST
  'price_1SpspFEt7E3y0JCw0Ogbax4e': 'pro',      // Plan Pro (Autónomo) anual - TEST
  'price_1SpssTEt7E3y0JCwfNFJFQjd': 'empresa',  // Plan Empresa mensual - TEST
  'price_1SpsrDEt7E3y0JCwchVxyBzR': 'empresa',  // Plan Empresa anual - TEST
};

// Archivo temporalmente vacío durante la transición a la extensión de Firebase
