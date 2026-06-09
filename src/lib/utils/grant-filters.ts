import type { SavedGrant as BaseSavedGrant } from '@/lib/firestore/saved-grants';

type SavedGrant = BaseSavedGrant & { amount?: string };

type GrantFilterState = {
    amountRange?: { min?: number; max?: number };
    types?: SavedGrant['type'][];
    urgency?: 'all' | 'open_now' | 'week' | 'month' | 'later';
    sources?: SavedGrant['source'][];
    status?: SavedGrant['status'][];
    searchText?: string;
};

type SortOption = {
    field: 'deadline' | 'amount' | 'savedAt' | 'relevance';
    direction: 'asc' | 'desc';
};

/**
 * Filtra una lista de ayudas según los criterios especificados
 */
export function filterGrants(grants: SavedGrant[], filters: GrantFilterState): SavedGrant[] {
    let filtered = [...grants];

    // Filtro por rango de cuantía
    if (filters.amountRange?.min !== undefined || filters.amountRange?.max !== undefined) {
        filtered = filtered.filter(grant => {
            if (!grant.amount && !grant.budget) return false;

            const value = grant.budget || parseAmountString(grant.amount || '');
            if (value === null) return false;

            if (filters.amountRange!.min !== undefined && value < filters.amountRange!.min) return false;
            if (filters.amountRange!.max !== undefined && value > filters.amountRange!.max) return false;

            return true;
        });
    }

    // Filtro por tipos
    if (filters.types && filters.types.length > 0) {
        filtered = filtered.filter(grant => filters.types!.includes(grant.type));
    }

    // Filtro por urgencia (basado en deadline)
    if (filters.urgency && filters.urgency !== 'all') {
        const now = new Date();
        filtered = filtered.filter(grant => {
            if (!grant.deadline) return filters.urgency === 'later';

            const deadline = grant.deadline;
            const daysUntilDeadline = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

            switch (filters.urgency) {
                case 'open_now':
                    return daysUntilDeadline >= 0;
                case 'week':
                    return daysUntilDeadline >= 0 && daysUntilDeadline <= 7;
                case 'month':
                    return daysUntilDeadline >= 0 && daysUntilDeadline <= 30;
                case 'later':
                    return daysUntilDeadline > 30;
                default:
                    return true;
            }
        });
    }

    // Filtro por fuentes
    if (filters.sources && filters.sources.length > 0) {
        filtered = filtered.filter(grant => filters.sources!.includes(grant.source));
    }

    // Filtro por estado
    if (filters.status && filters.status.length > 0) {
        filtered = filtered.filter(grant => filters.status!.includes(grant.status));
    }

    // Filtro por texto de búsqueda
    if (filters.searchText) {
        const searchLower = filters.searchText.toLowerCase();
        filtered = filtered.filter(grant =>
            grant.title.toLowerCase().includes(searchLower) ||
            grant.summary.toLowerCase().includes(searchLower) ||
            grant.tags.some((tag: string) => tag.toLowerCase().includes(searchLower))
        );
    }

    return filtered;
}

/**
 * Ordena una lista de ayudas según el criterio especificado
 */
export function sortGrants(grants: SavedGrant[], sortOption: SortOption): SavedGrant[] {
    const sorted = [...grants];

    sorted.sort((a, b) => {
        let comparison = 0;

        switch (sortOption.field) {
            case 'deadline':
                const aDeadline = a.deadline?.getTime() || Infinity;
                const bDeadline = b.deadline?.getTime() || Infinity;
                comparison = aDeadline - bDeadline;
                break;

            case 'amount':
                const aAmount = a.budget || parseAmountString(a.amount || '') || 0;
                const bAmount = b.budget || parseAmountString(b.amount || '') || 0;
                comparison = aAmount - bAmount;
                break;

            case 'savedAt':
                comparison = a.savedAt.getTime() - b.savedAt.getTime();
                break;

            case 'relevance':
            default:
                // Por defecto, ordenar por fecha de guardado (más reciente primero)
                comparison = b.savedAt.getTime() - a.savedAt.getTime();
                break;
        }

        return sortOption.direction === 'asc' ? comparison : -comparison;
    });

    return sorted;
}

/**
 * Calcula la urgencia de una ayuda basándose en su deadline
 */
export function getGrantUrgency(grant: SavedGrant): 'critical' | 'warning' | 'normal' | 'none' {
    if (!grant.deadline) return 'none';

    const now = new Date();
    const daysUntilDeadline = Math.ceil((grant.deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (daysUntilDeadline < 0) return 'none'; // Ya pasó
    if (daysUntilDeadline <= 7) return 'critical';
    if (daysUntilDeadline <= 30) return 'warning';
    return 'normal';
}

/**
 * Obtiene el color asociado a la urgencia
 */
export function getUrgencyColor(urgency: 'critical' | 'warning' | 'normal' | 'none'): string {
    switch (urgency) {
        case 'critical':
            return 'text-red-600 dark:text-red-400';
        case 'warning':
            return 'text-amber-600 dark:text-amber-400';
        case 'normal':
            return 'text-green-600 dark:text-green-400';
        case 'none':
        default:
            return 'text-gray-600 dark:text-gray-400';
    }
}

/**
 * Obtiene el color de fondo asociado a la urgencia
 */
export function getUrgencyBgColor(urgency: 'critical' | 'warning' | 'normal' | 'none'): string {
    switch (urgency) {
        case 'critical':
            return 'bg-red-100 dark:bg-red-900/20';
        case 'warning':
            return 'bg-amber-100 dark:bg-amber-900/20';
        case 'normal':
            return 'bg-green-100 dark:bg-green-900/20';
        case 'none':
        default:
            return 'bg-gray-100 dark:bg-gray-800/20';
    }
}

/**
 * Formatea el tiempo restante hasta el deadline
 */
export function formatTimeUntilDeadline(deadline: Date): string {
    const now = new Date();
    const daysUntil = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (daysUntil < 0) return 'Plazo cerrado';
    if (daysUntil === 0) return 'Cierra hoy';
    if (daysUntil === 1) return 'Cierra mañana';
    if (daysUntil <= 7) return `${daysUntil} días`;
    if (daysUntil <= 30) return `${Math.ceil(daysUntil / 7)} semanas`;
    return `${Math.ceil(daysUntil / 30)} meses`;
}

/**
 * Parsea una cadena de cuantía y extrae el valor numérico
 * Ejemplos: "10.000€", "10.000€ - 50.000€", "Hasta 50.000€"
 */
function parseAmountString(amount: string): number | null {
    if (!amount) return null;

    // Eliminar símbolos y espacios
    const cleaned = amount.replace(/[€$,\s]/g, '');

    // Buscar números
    const numbers = cleaned.match(/\d+/g);
    if (!numbers || numbers.length === 0) return null;

    // Si hay múltiples números (rango), tomar el primero
    return parseInt(numbers[0], 10);
}

/**
 * Obtiene etiquetas únicas de una lista de ayudas
 */
export function getUniqueTags(grants: SavedGrant[]): string[] {
    const tagsSet = new Set<string>();
    grants.forEach(grant => {
        grant.tags.forEach((tag: string) => tagsSet.add(tag));
    });
    return Array.from(tagsSet).sort();
}

/**
 * Obtiene el label en español para un estado
 */
export function getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
        to_review: 'Por revisar',
        preparing: 'Preparando',
        submitted: 'Solicitada',
        under_evaluation: 'En evaluación',
        approved: 'Concedida',
        rejected: 'Denegada',
    };
    return labels[status] || status;
}

/**
 * Obtiene el label en español para un tipo de ayuda
 */
export function getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
        grant: 'Subvención',
        tender: 'Licitación',
        loan: 'Préstamo',
        tax_benefit: 'Beneficio fiscal',
    };
    return labels[type] || type;
}

/**
 * Obtiene el label en español para una fuente
 */
export function getSourceLabel(source: string): string {
    const labels: Record<string, string> = {
        bdns: 'BDNS',
        placsp: 'Plataforma Contratación',
        ted: 'TED Europa',
        european_funds: 'Fondos Europeos',
        regional: 'Autonómica',
        local: 'Local',
        ico: 'ICO',
        sectoral: 'Sectorial',
        other: 'Otra',
    };
    return labels[source] || source;
}


