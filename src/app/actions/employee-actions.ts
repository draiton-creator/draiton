'use server';

import { createEmployeeUser as createEmployeeUserServer } from '@/lib/firebase/admin-actions';

export async function createEmployee(formData: FormData) {
  try {
    const employeeData = {
      email: formData.get('email') as string,
      name: formData.get('name') as string,
      phone: formData.get('phone') as string || undefined,
      ownerId: formData.get('ownerId') as string,
      position: formData.get('position') as string,
      professionalGroup: formData.get('professionalGroup') as string,
      nif: formData.get('nif') as string,
      socialSecurityNumber: formData.get('socialSecurityNumber') as string,
      contractType: formData.get('contractType') as string,
      workModality: formData.get('workModality') as string,
      weeklyHours: parseInt(formData.get('weeklyHours') as string, 10),
      annualHours: parseInt(formData.get('annualHours') as string, 10),
      vacationDays: parseInt(formData.get('vacationDays') as string, 10),
      grossAnnualSalary: parseFloat(formData.get('grossAnnualSalary') as string),
      hireDate: formData.get('hireDate') ? new Date(formData.get('hireDate') as string) : undefined,
      paymentFrequency: formData.get('paymentFrequency') as string,
      proratedExtraPays: formData.get('proratedExtraPays') === 'true',
      extraPaysConfig: formData.get('extraPaysConfig') as string,
      salaryType: formData.get('salaryType') as string,
      convenio: formData.get('convenio') as string,
      // Nuevos campos
      birthDate: formData.get('birthDate') ? new Date(formData.get('birthDate') as string) : undefined,
      nationality: (formData.get('nationality') as string) || undefined,
      educationLevel: (formData.get('educationLevel') as string) || undefined,
      addressMunicipality: (formData.get('addressMunicipality') as string) || undefined,
      addressPostalCode: (formData.get('addressPostalCode') as string) || undefined,
      addressCountry: (formData.get('addressCountry') as string) || undefined,
      workAddress: (formData.get('workAddress') as string) || undefined,
    };

    const result = await createEmployeeUserServer(employeeData);
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}