
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface NavItemProps {
  item: {
    name: string;
    href: string;
    icon: LucideIcon;
  };
  isCollapsed?: boolean; // Para un futuro modo colapsado del menú
}

export function NavItem({ item, isCollapsed = false }: NavItemProps) {
  const pathname = usePathname();
  const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));

  const linkContent = (
    <div className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ease-in-out",
      isActive
        ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
        : "text-muted-foreground hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-50",
      isCollapsed ? "justify-center" : ""
    )}>
      <item.icon className="h-5 w-5" />
      {!isCollapsed && <span className="font-semibold text-sm">{item.name}</span>}
    </div>
  );

  return (
    <TooltipProvider delayDuration={0}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link href={item.href}>
            {linkContent}
          </Link>
        </TooltipTrigger>
        {isCollapsed && (
          <TooltipContent side="right" className="bg-gray-900 text-white border-none rounded-md">
            <p>{item.name}</p>
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
}
