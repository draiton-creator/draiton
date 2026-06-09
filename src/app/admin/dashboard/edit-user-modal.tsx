
'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EditUserForm } from './edit-user-form';
import type { User } from './users-tab';

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export function EditUserModal({ isOpen, onClose, user, addNotification }: EditUserModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Editar Usuario</DialogTitle>
          <DialogDescription>
            Modifica los detalles del usuario <span className="font-semibold">{user.name}</span>.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto pr-6 -mr-6">
            <div className="py-4 pr-2">
                <EditUserForm user={user} onClose={onClose} addNotification={addNotification} />
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
