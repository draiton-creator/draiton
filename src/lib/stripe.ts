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
  'price_1SdanqDaJWPk1oF94oQKfJ4c': 'empresa',  // Plan empresa mes a mes - TEST
  'price_1Sdan8DaJWPk1oF9fRGdppbU': 'empresa',  // Plan empresa anual - TEST
  'price_1SdamoDaJWPk1oF9vTeHa0g4': 'pro',      // Plan Pro (Autónomo) mes a mes - TEST
  'price_1Sdam5DaJWPk1oF9IQyia1Ui': 'pro',      // Plan Pro (Autónomo) anual - TEST
};

// Archivo temporalmente vacío durante la transición a la extensión de Firebase
