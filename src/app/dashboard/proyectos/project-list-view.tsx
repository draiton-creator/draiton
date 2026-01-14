'use client';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronRight, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import type { Project, ProjectStatus } from './page';
import { cn } from '@/lib/utils';

interface ProjectListViewProps {
    projects: Project[];
    loading: boolean;
}

function getStatusBadgeClass(status: ProjectStatus) {
    switch (status) {
        case 'En Progreso': return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300';
        case 'Planificación': return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300';
        case 'Completado': return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300';
        case 'En Espera': return 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-900/30 dark:text-slate-300';
        case 'Cancelado': return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300';
        default: return 'bg-secondary text-secondary-foreground';
    }
}

const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

export function ProjectListView({ projects, loading }: ProjectListViewProps) {
    if (loading) {
        return (
            <div className="space-y-4">
                {[1, 2, 3].map(i => (
                    <div key={i} className="h-16 w-full animate-pulse bg-muted rounded-xl" />
                ))}
            </div>
        );
    }

    if (projects.length === 0) {
        return (
            <div className="h-64 flex flex-col items-center justify-center text-muted-foreground bg-muted/20 border-2 border-dashed border-muted/30 rounded-2xl">
                <p className="text-lg font-medium">No se encontraron proyectos</p>
                <p className="text-sm">Empieza creando uno nuevo arriba.</p>
            </div>
        );
    }

    return (
        <div className="bg-card/50 backdrop-blur-sm border border-muted/50 rounded-2xl overflow-hidden shadow-xl">
            <Table>
                <TableHeader className="bg-muted/50">
                    <TableRow className="hover:bg-transparent border-b-muted/20">
                        <TableHead className="font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Proyecto</TableHead>
                        <TableHead className="font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Cliente</TableHead>
                        <TableHead className="font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Estado</TableHead>
                        <TableHead className="font-bold text-muted-foreground uppercase tracking-wider text-[11px] w-[200px]">Progreso</TableHead>
                        <TableHead className="font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Entrega</TableHead>
                        <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {projects.map((project) => (
                        <TableRow key={project.id} className="group hover:bg-muted/20 border-b-muted/10 transition-colors">
                            <TableCell>
                                <Link href={`/dashboard/proyectos/${project.id}`} className="block">
                                    <div className="flex flex-col">
                                        <span className="font-bold group-hover:text-primary transition-colors">{project.name}</span>
                                        <span className="text-[10px] text-muted-foreground font-mono">ID: {project.id.slice(0, 8)}...</span>
                                    </div>
                                </Link>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-3">
                                    <Avatar className="h-8 w-8 border border-background shadow-sm">
                                        <AvatarImage src={`https://i.pravatar.cc/32?u=${project.client}`} />
                                        <AvatarFallback className="text-[10px] font-bold">{getInitials(project.client)}</AvatarFallback>
                                    </Avatar>
                                    <span className="text-sm font-medium">{project.client}</span>
                                </div>
                            </TableCell>
                            <TableCell>
                                <Badge variant="outline" className={cn("text-[10px] uppercase font-bold px-2 py-0.5 border-none", getStatusBadgeClass(project.status))}>
                                    {project.status}
                                </Badge>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-3">
                                    <div className="h-1.5 flex-1 bg-secondary rounded-full overflow-hidden">
                                        <div
                                            className={cn(
                                                "h-full transition-all duration-1000 ease-out rounded-full",
                                                project.status === 'En Progreso' ? 'bg-blue-500' :
                                                    project.status === 'Completado' ? 'bg-emerald-500' : 'bg-primary'
                                            )}
                                            style={{ width: `${project.progress || 0}%` }}
                                        />
                                    </div>
                                    <span className="text-[11px] font-bold tabular-nums">{project.progress || 0}%</span>
                                </div>
                            </TableCell>
                            <TableCell>
                                <span className="text-xs font-medium text-muted-foreground">
                                    {project.endDate ? format(project.endDate, 'dd MMM yyyy', { locale: es }) : 'No definida'}
                                </span>
                            </TableCell>
                            <TableCell>
                                <Link href={`/dashboard/proyectos/${project.id}`}>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </Link>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
