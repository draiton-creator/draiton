/*
 * Aplicación: Draiton
 * Desarrollador: Diego Gómez Marín
 * Año: 2026
 * Descripción: Función para generar PDF con los datos del empleado
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Employee } from '../finanzas/empleados/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { db } from '@/lib/firebase/config';
import { doc, getDoc } from 'firebase/firestore';

// Función auxiliar para formatear fechas de forma segura
const safeFormatDate = (date: Date | any, pattern: string = 'dd MMMM yyyy'): string => {
  if (!date) return 'Not specified';

  // Si es un objeto Timestamp de Firebase
  if (date.toDate && typeof date.toDate === 'function') {
    date = date.toDate();
  }

  // Verificar si es una fecha válida
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    return 'Invalid date';
  }

  try {
    return format(date, pattern, { locale: es });
  } catch (error) {
    console.error('Error formateando fecha:', error);
    return 'Invalid date';
  }
};

export const generateEmployeeDataPDF = async (employee: Employee, ownerId: string) => {
  const pdfDoc = new jsPDF();

  // Obtener el nombre de la empresa
  let companyName = "Empresa";
  if (ownerId) {
    try {
      const companyDocRef = doc(db, 'users', ownerId);
      const companyDoc = await getDoc(companyDocRef);
      if (companyDoc.exists()) {
        const userData = companyDoc.data();
        companyName = userData.company?.name || userData.displayName || "Empresa";
      }
    } catch (error) {
      console.error("Error obteniendo el nombre de la empresa:", error);
      // Si es un error de permisos, no revelar información sensible
      if (error instanceof Error && error.message.includes('permission')) {
        console.warn("Permiso denegado para acceder a los datos de la empresa");
      }
      companyName = "Empresa";
    }
  }

  // Add title
  pdfDoc.setFontSize(20);
  pdfDoc.text('Documento Oficial de Empleado', 105, 20, { align: 'center' });

  // Add company name
  pdfDoc.setFontSize(16);
  pdfDoc.text(`Empresa: ${companyName}`, 20, 35);

  // Add issue date
  pdfDoc.setFontSize(12);
  pdfDoc.text(`Fecha de Emisión: ${safeFormatDate(new Date(), 'dd MMMM yyyy')}`, 20, 45);

  // Add personal data
  pdfDoc.setFontSize(14);
  pdfDoc.text('DATOS PERSONALES', 20, 60);

  const personalData = [
    ['Nombre:', employee.name],
    ['Correo electrónico:', employee.email],
    ['Teléfono:', employee.phone || 'No especificado'],
    ['Puesto:', employee.position],
    ['NIF:', employee.nif],
    ['Número de Seguridad Social:', employee.socialSecurityNumber],
    ['Nivel Formativo:', employee.educationLevel || 'No especificado'],
    ['Nacionalidad:', employee.nationality || 'No especificado'],
    ['País de Residencia:', employee.addressCountry || 'No especificado'],
    ['Municipio de Residencia:', employee.addressMunicipality || 'No especificado'],
    ['Código Postal:', employee.addressPostalCode || 'No especificado'],
    ['Dirección de Trabajo:', employee.workAddress || 'No especificado'],
    ['Fecha de Nacimiento:', employee.birthDate ? safeFormatDate(employee.birthDate, 'dd MMMM yyyy') : 'No especificado'],
    ['Género:', employee.gender === 'hombre' ? 'Hombre' : employee.gender === 'mujer' ? 'Mujer' : employee.gender === 'no_definido' ? 'No definido' : 'No especificado'],
    ['Número de Hijos:', employee.numberOfChildren !== undefined ? String(employee.numberOfChildren) : 'No especificado']
  ];

  // Add personal data table
  autoTable(pdfDoc, {
    startY: 70,
    head: [['Campo', 'Valor']],
    body: personalData,
    theme: 'grid',
    styles: { fontSize: 10 },
    headStyles: { fillColor: [22, 103, 176], textColor: [255, 255, 255], fontStyle: 'bold' }, // Azul oscuro
    bodyStyles: { fillColor: [248, 250, 252] }, // Fondo ligeramente gris para las filas
    alternateRowStyles: { fillColor: [255, 255, 255] }, // Blanco para filas alternas
    margin: { left: 20, right: 20 }
  });

  // Add contract data
  const startY = (pdfDoc as any).lastAutoTable.finalY + 10;
  pdfDoc.setFontSize(14);
  pdfDoc.text('DATOS DEL CONTRATO', 20, startY);

  const contractData = [
    ['Fecha de Contratación:', employee.hireDate ? safeFormatDate(employee.hireDate, 'dd MMMM yyyy') : 'No especificado'],
    ['Tipo de Contrato:', employee.contractType],
    ['Modalidad de Trabajo:', employee.workModality === 'Mixto'
      ? `${employee.workModality} (${employee.presencialPercentage || 50}% Presencial / ${employee.remotePercentage || 50}% Remoto)`
      : employee.workModality || 'No especificado'],
    ['Categoría Profesional:', employee.professionalGroup || 'No especificado'],
    ['Frecuencia de Pago:', employee.paymentFrequency || 'No especificado'],
    ['Convenio Colectivo:', employee.convenio || 'No especificado'],
    ['Tipo de Salario:', employee.salaryType || 'No especificado'],
    ['Salario Anual:', employee.salaryType === 'Según Convenio' ? 'Según Convenio' : `€${employee.grossAnnualSalary.toLocaleString('es-ES')}`],
    ['Horas Semanales:', employee.weeklyHours ? `${employee.weeklyHours} horas` : 'No especificado'],
    ['Horas Anuales:', employee.annualHours ? `${employee.annualHours} horas` : 'No especificado'],
    ['Días de Vacaciones Anuales:', employee.vacationDays || 23],
    ['Pagas Extra:', employee.proratedExtraPays
      ? `Prorrateadas mensualmente (${employee.extraPaysConfig || '2 Pagas'})`
      : (employee.extraPaysConfig || '2 Pagas (Julio y Diciembre)')]
  ];

  // Add contract data table
  autoTable(pdfDoc, {
    startY: startY + 10,
    head: [['Campo', 'Valor']],
    body: contractData,
    theme: 'grid',
    styles: { fontSize: 10 },
    headStyles: { fillColor: [22, 103, 176], textColor: [255, 255, 255], fontStyle: 'bold' }, // Azul oscuro
    bodyStyles: { fillColor: [248, 250, 252] }, // Fondo ligeramente gris para las filas
    alternateRowStyles: { fillColor: [255, 255, 255] }, // Blanco para filas alternas
    margin: { left: 20, right: 20 }
  });

  // Add footer
  const finalY = (pdfDoc as any).lastAutoTable.finalY + 20;
  pdfDoc.setFontSize(10);
  pdfDoc.text('Este documento certifica la relación laboral entre el empleado y la empresa.', 20, finalY);
  pdfDoc.text('Tiene validez oficial como justificante de empleo.', 20, finalY + 10);

  // Save the PDF
  pdfDoc.save(`datos_empleado_${employee.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`);
};