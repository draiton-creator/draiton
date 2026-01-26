
import { ReactNode } from 'react';
import { NavItem } from '@/components/layout/nav-item';
import { Zap, Lightbulb, Search, Bot, BarChart, Settings, LifeBuoy } from 'lucide-react';

const aiToolsNav = [
  { name: 'Centro de IA', href: '/dashboard/herramientas-ia', icon: Zap },
  { name: 'Ideas y Oportunidades', href: '/dashboard/herramientas-ia/oportunidades', icon: Lightbulb },
  { name: 'Marketing & Redes Sociales', href: '/dashboard/herramientas-ia/marketing', icon: BarChart },
  { name: 'Asistente Fiscal', href: '/dashboard/asistente-ia', icon: Bot }, // Re-usa el existente
];

export default function HerramientasIALayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full bg-gray-50/50 dark:bg-gray-900/50 rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-800">
      <aside className="w-64 flex flex-col bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 p-4">
        <div className="p-4 mb-4">
            <h2 className="text-xl font-bold tracking-tighter text-gray-900 dark:text-white flex items-center gap-2">
                <Zap className="h-6 w-6 text-primary" />
                <span>Draiton AI</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-1">Potencia para tu negocio</p>
        </div>
        <nav className="flex-1 space-y-2">
          {aiToolsNav.map((item) => (
            <NavItem key={item.name} item={item} />
          ))}
        </nav>
        <div className="mt-auto space-y-2">
            <NavItem item={{ name: 'Configuración', href: '/dashboard/herramientas-ia/configuracion', icon: Settings }} />
            <NavItem item={{ name: 'Ayuda y Soporte', href: '/dashboard/soporte', icon: LifeBuoy }} />
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-8">
        {children}
      </main>
    </div>
  );
}
