
'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { PlusCircle } from 'lucide-react';
import { CreateTaskForm } from './create-task-form';
import type { Project } from '../proyectos/page';

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  users: { id: string; name: string; }[];
}

export function CreateTaskModal({ isOpen, onClose, projects, users }: CreateTaskModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[95vh] flex flex-col rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
        <DialogHeader className="bg-primary/5 p-8 border-b border-primary/10">
          <DialogTitle className="text-3xl font-black tracking-tight flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
              <PlusCircle className="h-6 w-6 text-white" />
            </div>
            Nueva Tarea <span className="text-primary/40 font-light text-xl">Ágil</span>
          </DialogTitle>
          <DialogDescription className="text-muted-foreground font-medium pt-2">
            Rellena los detalles para añadir una nueva pieza a tu flujo de trabajo.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto p-8 pt-6">
          <CreateTaskForm onClose={onClose} projects={projects} users={users} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
