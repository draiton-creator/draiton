import { adminDb } from '@/lib/firebase-admin';

const VERIFACTU_MODE = process.env.VERIFACTU_MODE || 'test';

interface VerifactiNifResponse {
  success: boolean;
  message: string;
  data?: any;
}

class NifsApiClient {
  private masterApiKey: string;
  private baseUrl: string;

  constructor() {
    this.masterApiKey = process.env.VERIFACTI_MASTER_API_KEY || process.env.VERIFACTU_API_KEY || '';
    if (!this.masterApiKey) {
      throw new Error('VERIFACTI_MASTER_API_KEY o VERIFACTU_API_KEY no está definida.');
    }
    this.baseUrl = process.env.VERIFACTU_API_URL || 'https://api.verifacti.com';
  }

  async validarNif(nif: string): Promise<VerifactiNifResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/nifs/validar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.masterApiKey}`,
        },
        body: JSON.stringify({ nif }),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: result.message || result.error || `Error ${response.status} al validar NIF`,
        };
      }

      return {
        success: true,
        message: 'NIF validado correctamente',
        data: result,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error de conexión al validar NIF',
      };
    }
  }

  async registrarNif(
    nif: string,
    nombreRazon: string,
    direccionData?: {
      direccion?: string;
      poblacion?: string;
      cp?: string;
      provincia?: string;
    }
  ): Promise<VerifactiNifResponse> {
    try {
      const body: any = [{
        nif,
        nombre: nombreRazon,
        entorno: VERIFACTU_MODE,
      }];

      if (direccionData) {
        if (direccionData.direccion) body[0].direccion = direccionData.direccion;
        if (direccionData.poblacion) body[0].poblacion = direccionData.poblacion;
        if (direccionData.cp) body[0].cp = direccionData.cp;
        if (direccionData.provincia) body[0].provincia = direccionData.provincia;
      }

      const response = await fetch(`${this.baseUrl}/nifs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.masterApiKey}`,
        },
        body: JSON.stringify(body),
      });

      const result = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          // El NIF ya existe pero puede estar desactivado. Intentar reactivar.
          const reactivacion = await this.reactivarNif(nif);
          if (reactivacion.success) {
            return {
              success: true,
              message: 'NIF reactivado correctamente en Verifacti',
              data: reactivacion.data,
            };
          }
          return {
            success: false,
            message: 'Este NIF ya está registrado en Verifacti y no se pudo reactivar.',
          };
        }
        return {
          success: false,
          message: result.message || result.error || `Error ${response.status} al registrar NIF`,
        };
      }

      return {
        success: true,
        message: 'NIF registrado correctamente en Verifacti',
        data: result,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error de conexión al registrar NIF',
      };
    }
  }

  async getApiKey(nif: string): Promise<VerifactiNifResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/nifs/keys/${VERIFACTU_MODE}/${nif}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.masterApiKey}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: result.message || result.error || `Error ${response.status} al obtener API key`,
        };
      }

      return {
        success: true,
        message: 'API key obtenida correctamente',
        data: result,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error de conexión al obtener API key',
      };
    }
  }

  async obtenerInfoNif(nif: string): Promise<VerifactiNifResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/nifs/${VERIFACTU_MODE}/${nif}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.masterApiKey}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: result.message || result.error || `Error ${response.status} al obtener info del NIF`,
        };
      }

      return {
        success: true,
        message: 'Información del NIF obtenida',
        data: result,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error de conexión al obtener info del NIF',
      };
    }
  }

  async desactivarNif(nif: string): Promise<VerifactiNifResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/nifs/${VERIFACTU_MODE}/${nif}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.masterApiKey}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: result.message || result.error || `Error ${response.status} al desactivar NIF`,
        };
      }

      return {
        success: true,
        message: 'NIF desactivado correctamente en Verifacti',
        data: result,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error de conexión al desactivar NIF',
      };
    }
  }

  async reactivarNif(nif: string): Promise<VerifactiNifResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/nifs/activate/${VERIFACTU_MODE}/${nif}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${this.masterApiKey}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: result.message || result.error || `Error ${response.status} al reactivar NIF`,
        };
      }

      return {
        success: true,
        message: 'NIF reactivado correctamente en Verifacti',
        data: result,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error de conexión al reactivar NIF',
      };
    }
  }

  async generarModeloRepresentacion(
    nif: string,
    entityData: {
      tipo_entidad: 'fisica' | 'juridica';
      nombre?: string;
      municipio?: string;
      calle?: string;
      numero?: string;
      nombre_entidad?: string;
      municipio_entidad?: string;
      calle_entidad?: string;
      numero_entidad?: string;
      nombre_representante?: string;
      nif_representante?: string;
      municipio_representante?: string;
      calle_representante?: string;
      numero_representante?: string;
    }
  ): Promise<VerifactiNifResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/representacion/generar/${nif}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.masterApiKey}`,
        },
        body: JSON.stringify(entityData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return {
          success: false,
          message: `Error ${response.status} al generar modelo: ${errorText}`,
        };
      }

      const buffer = await response.arrayBuffer();
      return {
        success: true,
        message: 'Modelo de representación generado correctamente',
        data: Buffer.from(buffer),
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error de conexión al generar modelo de representación',
      };
    }
  }

  async enviarModeloRepresentacion(nif: string, signedPdfBuffer: Buffer): Promise<VerifactiNifResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/representacion/enviar/${nif}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
          'Authorization': `Bearer ${this.masterApiKey}`,
        },
        body: new Uint8Array(signedPdfBuffer),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: result.message || result.error || `Error ${response.status} al enviar modelo de representación`,
        };
      }

      return {
        success: true,
        message: 'Modelo de representación enviado correctamente',
        data: result,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error de conexión al enviar modelo de representación',
      };
    }
  }

  async estadoRepresentacion(nif: string): Promise<VerifactiNifResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/representacion/estado/${nif}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.masterApiKey}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: result.message || result.error || `Error ${response.status} al obtener estado de representación`,
        };
      }

      return {
        success: true,
        message: 'Estado de representación obtenido',
        data: result,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error de conexión al obtener estado de representación',
      };
    }
  }

  async descargarRepresentacion(nif: string): Promise<VerifactiNifResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/representacion/descargar/${nif}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.masterApiKey}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        return {
          success: false,
          message: `Error ${response.status} al descargar modelo: ${errorText}`,
        };
      }

      const buffer = await response.arrayBuffer();
      return {
        success: true,
        message: 'Modelo de representación descargado',
        data: Buffer.from(buffer),
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error de conexión al descargar modelo de representación',
      };
    }
  }

  async cancelarRepresentacion(nif: string): Promise<VerifactiNifResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/representacion/cancelar/${nif}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${this.masterApiKey}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: result.message || result.error || `Error ${response.status} al cancelar representación`,
        };
      }

      return {
        success: true,
        message: 'Representación cancelada correctamente',
        data: result,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error de conexión al cancelar representación',
      };
    }
  }
}

export const nifsClient = new NifsApiClient();
export { VERIFACTU_MODE };
