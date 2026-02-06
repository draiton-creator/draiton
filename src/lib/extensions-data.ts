
import {
    ShoppingCart,
    Store,
    Globe,
    LayoutGrid,
    Users,
    Clock,
    BarChart3,
    FileText,
    Upload,
    GraduationCap,
    Receipt,
    CreditCard,
    Briefcase,
    Megaphone,
    Box,
    Truck,
    Activity
} from 'lucide-react';

export interface Extension {
    id: string;
    slug: string;
    name: string;
    description: string;
    longDescription: string;
    category: 'E-commerce' | 'RRHH' | 'Finanzas' | 'Productividad' | 'Marketing' | 'Ventas';
    icon: any; // Lucide Icon
    price: string;
    priceUnit?: string;
    tags?: string[];
    benefits: string[];
    features: string[];
    compatibility: string[];
    image?: string; // URL for a hero image if needed
}

export const EXTENSIONS_DATA: Extension[] = [
    {
        id: 'prestashop',
        slug: 'integracion-prestashop',
        name: 'Integración PrestaShop',
        description: 'Sincroniza tu tienda PrestaShop con Draiton en tiempo real.',
        longDescription: 'Conecta tu tienda online PrestaShop y automatiza la gestión de pedidos, stock y clientes. Olvídate de la doble entrada de datos y mantén tu inventario siempre actualizado.',
        category: 'E-commerce',
        icon: ShoppingCart,
        price: '9.99',
        priceUnit: '/mes',
        benefits: ['Ahorro de tiempo en gestión', 'Stock siempre actualizado', 'Facturación automática de pedidos'],
        features: ['Sincronización de productos', 'Importación de pedidos', 'Sincronización de clientes', 'Actualización de stock bi-direccional'],
        compatibility: ['PrestaShop 1.7+', 'PrestaShop 8.0+']
    },
    {
        id: 'woocommerce',
        slug: 'integracion-woocommerce',
        name: 'Integración WooCommerce',
        description: 'Conecta tu tienda WooCommerce y automatiza tu facturación.',
        longDescription: 'La solución definitiva para tiendas WooCommerce. Importa pedidos automáticamente, genera facturas y actualiza el stock en Draiton sin esfuerzo.',
        category: 'E-commerce',
        icon: Store,
        price: '9.99',
        priceUnit: '/mes',
        benefits: ['Automatización total', 'Reducción de errores humanos', 'Control de stock centralizado'],
        features: ['Sincronización de pedidos en tiempo real', 'Mapeo de impuestos', 'Gestión de devoluciones', 'Soporte para variaciones de productos'],
        compatibility: ['WooCommerce 5.0+', 'WordPress 6.0+']
    },
    {
        id: 'shopify',
        slug: 'sincronizacion-shopify',
        name: 'Sincronización Shopify',
        description: 'Tu e-commerce en Shopify, perfectamente integrado con tu ERP.',
        longDescription: 'Escala tu negocio en Shopify con la potencia de Draiton. Gestiona miles de pedidos diarios y mantén tu contabilidad al día automáticamente.',
        category: 'E-commerce',
        icon: Globe,
        price: '14.99',
        priceUnit: '/mes',
        benefits: ['Gestión multitienda', 'Informes financieros detallados', 'Conciliación de pagos de Shopify Payments'],
        features: ['Sincronización de productos y colecciones', 'Gestión de inventario multi-ubicación', 'Importación de clientes', 'Facturación automática'],
        compatibility: ['Todas las versiones de Shopify']
    },
    {
        id: 'wix',
        slug: 'sincronizacion-wix',
        name: 'Sincronización Wix',
        description: 'Integra tu tienda Wix Stores y gestiona todo desde un solo lugar.',
        longDescription: 'Simplifica la gestión de tu tienda Wix. Draiton se encarga de la facturación y el inventario para que tú te centres en vender.',
        category: 'E-commerce',
        icon: LayoutGrid,
        price: '9.99',
        priceUnit: '/mes',
        benefits: ['Fácil configuración', 'Sincronización automática', 'Soporte dedicado'],
        features: ['Importación de pedidos', 'Sincronización de inventario', 'Gestión de clientes', 'Facturas personalizadas'],
        compatibility: ['Wix Stores']
    },
    {
        id: 'amazon',
        slug: 'sincronizacion-amazon',
        name: 'Sincronización Amazon',
        description: 'Vende en Amazon y factura en Draiton. Sincronización pro.',
        longDescription: 'Domina el marketplace más grande del mundo. Draiton descarga tus pedidos de Amazon Seller Central, genera las facturas y calcula los beneficios reales descontando las tarifas de Amazon.',
        category: 'E-commerce',
        icon: Box,
        price: '19.99',
        priceUnit: '/mes',
        benefits: ['Cálculo de margen real', 'Gestión de FBA y FBM', 'Facturación automática a clientes'],
        features: ['Sincronización de pedidos FBA/FBM', 'Desglose de tarifas de Amazon', 'Conciliación de pagos', 'Gestión de inventario'],
        compatibility: ['Amazon Seller Central (Europa y NA)']
    },
    {
        id: 'holded',
        slug: 'importacion-holded',
        name: 'Importador Holded',
        description: 'Migra tus datos de Holded a Draiton en un clic.',
        longDescription: '¿Te cambias a Draiton? Trae todo tu historial contigo. Importa clientes, facturas, gastos y productos desde Holded de forma rápida y segura.',
        category: 'Productividad',
        icon: Upload,
        price: 'Gratis',
        benefits: ['Migración sin dolor', 'Conserva tu historial', 'Configuración automática'],
        features: ['Importación de contactos', 'Importación de facturas de venta y compra', 'Importación de productos', 'Mapeo de cuentas contables'],
        compatibility: ['Exportaciones de Holded (Excel/CSV)']
    },
    {
        id: 'turnos',
        slug: 'creacion-turnos',
        name: 'Gestión de Turnos',
        description: 'Planifica los horarios y turnos de tu equipo fácilmente.',
        longDescription: 'Organiza los turnos de trabajo de tus empleados de manera visual. Evita solapamientos, gestiona cambios de turno y asegura la cobertura necesaria en cada momento.',
        category: 'RRHH',
        icon: Clock,
        price: '4.99',
        priceUnit: '/mes',
        benefits: ['Planificación visual', 'Comunicación automática a empleados', 'Control de horas trabajadas'],
        features: ['Calendario interactivo', 'Turnos rotativos', 'Notificaciones a empleados', 'Informes de horas'],
        compatibility: ['Módulo de RRHH Draiton']
    },
    {
        id: 'fichaje',
        slug: 'modulo-fichaje',
        name: 'Fichaje de Empleados',
        description: 'Cumple con la ley de control horario. Fichaje digital y geolocalizado.',
        longDescription: 'El sistema de fichaje más sencillo y potente. Permite a tus empleados fichar desde el móvil o el ordenador, con geolocalización opcional y control de pausas.',
        category: 'RRHH',
        icon: Activity,
        price: 'Incluido',
        tags: ['Incluido en Pack Empresa', 'Oferta Lanzamiento'],
        benefits: ['Cumplimiento legal garantizado', 'Fichaje desde cualquier lugar', 'Informes para inspecciones'],
        features: ['Fichaje web y móvil', 'Geolocalización', 'Gestión de pausas', 'Informes oficiales'],
        compatibility: ['App Móvil Draiton', 'Portal del Empleado']
    },
    {
        id: 'crm',
        slug: 'crm-avanzado',
        name: 'CRM Avanzado',
        description: 'Potencia tus ventas con un CRM integrado y fácil de usar.',
        longDescription: 'Gestiona tus oportunidades de venta desde el primer contacto hasta el cierre. Pipeline visual, seguimiento de correos y automatización de tareas comerciales.',
        category: 'Ventas',
        icon: BarChart3,
        price: 'Incluido',
        tags: ['Incluido en Pack Empresa', 'Incluido en Pack Autónomo', 'Oferta Lanzamiento'],
        benefits: ['Aumento de conversión', 'Mejor seguimiento de clientes', 'Centralización de datos'],
        features: ['Pipeline Kanban', 'Tracking de emails', 'Gestión de tareas', 'Scoring de leads'],
        compatibility: ['Módulo de Contactos', 'Email Integration']
    },
    {
        id: 'verifactu',
        slug: 'verifactu',
        name: 'Módulo Verifactu',
        description: 'Adáptate a la nueva ley antifraude con Veri*factu.',
        longDescription: 'Cumple con la normativa Veri*factu sin complicaciones. Draiton garantiza la inalterabilidad, trazabilidad y conservación de tus registros de facturación.',
        category: 'Finanzas',
        icon: FileText,
        price: 'Incluido',
        tags: ['Incluido en Pack Empresa', 'Incluido en Pack Autónomo'],
        benefits: ['Tranquilidad legal', 'Envío automático a Hacienda (opcional)', 'Seguridad de datos'],
        features: ['Huella digital en facturas', 'Códigos QR Veri*factu', 'Registro de eventos', 'Certificación de software'],
        compatibility: ['Facturación Draiton']
    },
    {
        id: 'import-empleados',
        slug: 'importacion-masiva-empleados',
        name: 'Importación Masiva Empleados',
        description: 'Da de alta a cientos de empleados en segundos mediante Excel.',
        longDescription: 'Ideal para grandes empresas. Sube un archivo Excel con los datos de tus empleados y crea sus fichas, usuarios y accesos al portal del empleado automáticamente.',
        category: 'RRHH',
        icon: Users,
        price: 'Gratis',
        benefits: ['Ahorro masivo de tiempo', 'Sin errores manuales', 'Puesta en marcha inmediata'],
        features: ['Validación de datos', 'Creación de usuarios automática', 'Envío de invitaciones', 'Plantilla descargable'],
        compatibility: ['Excel', 'CSV']
    },
    {
        id: 'formacion',
        slug: 'formacion-empleados',
        name: 'Formación de Empleados',
        description: 'Gestiona planes de formación y desarrollo para tu equipo.',
        longDescription: 'Invierte en tu talento. Crea y asigna cursos, sigue el progreso de los empleados y gestiona las bonificaciones de la formación.',
        category: 'RRHH',
        icon: GraduationCap,
        price: '9.99',
        priceUnit: '/mes',
        benefits: ['Mejora del talento', 'Mayor retención de empleados', 'Control de costes de formación'],
        features: ['Catálogo de cursos', 'Seguimiento de progreso', 'Evaluaciones', 'Certificados'],
        compatibility: ['Portal del Empleado']
    },
    {
        id: 'nominas',
        slug: 'generador-nominas',
        name: 'Generador de Nóminas',
        description: 'Calcula y genera nóminas automáticamente cada mes.',
        longDescription: 'Simplifica la gestión de nóminas. Draiton calcula sueldos, retenciones y seguridad social, y genera los recibos de nómina listos para enviar a tus empleados.',
        category: 'RRHH',
        icon: Receipt,
        price: 'Incluido',
        tags: ['Incluido en Pack Empresa', 'Oferta Lanzamiento'],
        benefits: ['Ahorro en gestoría', 'Nóminas siempre a tiempo', 'Acceso directo para empleados'],
        features: ['Cálculo automático IRPF/SS', 'Gestión de variables', 'Remesas bancarias SEPA', 'Envío por email'],
        compatibility: ['Módulo RRHH', 'Contabilidad']
    },
    {
        id: 'tpv',
        slug: 'tpv-virtual',
        name: 'TPV Virtual',
        description: 'Cobra con tarjeta directamente desde Draiton.',
        longDescription: 'Convierte tu ordenador o tablet en un datáfono. Cobra facturas en el momento o acepta pagos online a través de pasarelas seguras integradas.',
        category: 'Ventas',
        icon: CreditCard,
        price: '14.99',
        priceUnit: '/mes',
        benefits: ['Cobros más rápidos', 'Conciliación automática', 'Menor tasa de impagos'],
        features: ['Integración con Stripe/Redsys', 'Enlace de pago', 'Terminal virtual', 'Gestión de suscripciones'],
        compatibility: ['Stripe', 'Redsys', 'Facturación']
    },
    {
        id: 'sumup',
        slug: 'importar-sumup',
        name: 'Importar desde SumUp',
        description: 'Sincroniza tus ventas y cobros de SumUp automáticamente.',
        longDescription: 'Conecta tu cuenta de SumUp y automatiza la contabilidad de tus cobros con tarjeta. Importa transacciones, tickets y comisiones directamente a Draiton.',
        category: 'Finanzas',
        icon: CreditCard,
        price: 'Gratis',
        benefits: ['Conciliación bancaria automática', 'Importación de tickets', 'Control de comisiones'],
        features: ['Sincronización diaria', 'Desglose de tipos de IVA', 'Asignación a clientes', 'Informes de ventas'],
        compatibility: ['Lectores SumUp Air/Solo', 'SumUp 3G']
    },
    {
        id: 'debitoor',
        slug: 'importar-debitoor',
        name: 'Importar desde Debitoor',
        description: 'Migra tus facturas y clientes desde Debitoor fácilmente.',
        longDescription: 'Si vienes de Debitoor, esta herramienta es para ti. Importa todo tu historial de facturación, gastos y listado de clientes en unos pocos clics.',
        category: 'Finanzas',
        icon: FileText,
        price: 'Gratis',
        benefits: ['Migración rápida', 'Sin pérdida de datos', 'Continuidad de negocio'],
        features: ['Importación de facturas de venta', 'Importación de gastos', 'Importación de clientes y productos', 'Mapeo de series'],
        compatibility: ['Exportación Debitoor (CSV/Excel)']
    },
    {
        id: 'qonto',
        slug: 'importar-qonto',
        name: 'Importar desde Qonto',
        description: 'Conecta tu banco Qonto para una contabilidad automatizada.',
        longDescription: 'Integra tu cuenta bancaria de empresa Qonto. Los movimientos se descargan automáticamente para que puedas conciliarlos con tus facturas y gastos en tiempo real.',
        category: 'Finanzas',
        icon: Briefcase,
        price: 'Incluido',
        tags: ['Incluido en Pack Empresa'],
        benefits: ['Conciliación en tiempo real', 'Ahorro de tiempo administrativo', 'Adiós a los extractos en papel'],
        features: ['Descarga automática de movimientos', 'Adjuntar recibos a transacciones', 'Reglas de conciliación', 'Saldo en tiempo real'],
        compatibility: ['Cuenta Qonto Business']
    },
    {
        id: 'hubspot',
        slug: 'importar-hubspot',
        name: 'Importar desde HubSpot',
        description: 'Sincroniza tus contactos y negocios desde HubSpot.',
        longDescription: 'Mantén tu CRM y tu facturación alineados. Importa empresas y contactos desde HubSpot y genera facturas en Draiton a partir de tus negocios ganados.',
        category: 'Ventas',
        icon: Megaphone,
        price: '14.99',
        priceUnit: '/mes',
        benefits: ['Datos unificados', 'Flujo de ventas a facturación', 'Mejor visión del cliente'],
        features: ['Sincronización bidireccional de contactos', 'Creación de facturas desde Deals', 'Estado de pago en HubSpot', 'Segmentación avanzada'],
        compatibility: ['HubSpot CRM Free/Starter/Pro']
    }
];
