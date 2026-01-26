
import { type Absence, type AbsenceStatus } from './types';

export const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

export const getAbsenceCategory = (type: Absence['type']) => {
    switch (type) {
        case 'Vacaciones': return { color: 'bg-blue-500', text: 'text-blue-500', light: 'bg-blue-50' };
        case 'Baja por enfermedad': return { color: 'bg-orange-500', text: 'text-orange-500', light: 'bg-orange-50' };
        case 'Paternidad/Maternidad': return { color: 'bg-purple-500', text: 'text-purple-500', light: 'bg-purple-50' };
        case 'Día propio': return { color: 'bg-emerald-500', text: 'text-emerald-500', light: 'bg-emerald-50' };
        case 'Festivo': return { color: 'bg-indigo-500', text: 'text-indigo-500', light: 'bg-indigo-50' };
        default: return { color: 'bg-gray-500', text: 'text-gray-500', light: 'bg-gray-50' };
    }
};

export const getStatusBadge = (status: AbsenceStatus) => {
    switch (status) {
        case 'Aprobada': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
        case 'Pendiente': return 'bg-amber-50 text-amber-700 border-amber-100';
        case 'Rechazada': return 'bg-rose-50 text-rose-700 border-rose-100';
        default: return 'bg-gray-50 text-gray-700 border-gray-100';
    }
};
