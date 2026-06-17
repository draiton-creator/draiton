'use client';

import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Users, Loader2 } from 'lucide-react';

interface Employee {
  id: string;
  displayName: string;
  email?: string;
}

interface ProjectMemberSelectorProps {
  ownerId: string;
  value: string[];
  onChange: (memberIds: string[]) => void;
}

export function ProjectMemberSelector({ ownerId, value, onChange }: ProjectMemberSelectorProps) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ownerId || !db) {
      setLoading(false);
      return;
    }

    const fetchEmployees = async () => {
      setLoading(true);
      try {
        const q = query(collection(db, 'users'), where('companyOwnerId', '==', ownerId));
        const snapshot = await getDocs(q);
        const list: Employee[] = snapshot.docs.map(doc => ({
          id: doc.id,
          displayName: doc.data().displayName || 'Empleado',
          email: doc.data().email,
        }));
        setEmployees(list);
      } catch (error) {
        console.error('Error fetching employees:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployees();
  }, [ownerId]);

  const toggleMember = (employeeId: string) => {
    if (value.includes(employeeId)) {
      onChange(value.filter(id => id !== employeeId));
    } else {
      onChange([...value, employeeId]);
    }
  };

  const getInitials = (name: string) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        Cargando empleados...
      </div>
    );
  }

  if (employees.length === 0) {
    return (
      <div className="text-sm text-muted-foreground py-2">
        No hay empleados registrados en esta empresa.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-slate-500/70">
          <Users className="h-3 w-3" />
          Miembros del Proyecto
        </div>
        <span className="text-[10px] text-muted-foreground font-medium">
          {value.length} de {employees.length} seleccionados
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 rounded-xl border border-slate-200/60 bg-white/50">
        {employees.map(employee => (
          <div
            key={employee.id}
            className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-all hover:bg-slate-100/80 ${
              value.includes(employee.id) ? 'bg-primary/5 border border-primary/20' : 'border border-transparent'
            }`}
            onClick={() => toggleMember(employee.id)}
          >
            <Checkbox
              checked={value.includes(employee.id)}
              onCheckedChange={() => toggleMember(employee.id)}
              className="shrink-0"
            />
            <Avatar className="h-7 w-7 border border-background shadow-sm">
              <AvatarFallback className="text-[10px] font-bold bg-slate-100 text-slate-600">
                {getInitials(employee.displayName)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium truncate">{employee.displayName}</span>
              {employee.email && (
                <span className="text-[10px] text-muted-foreground truncate">{employee.email}</span>
              )}
            </div>
          </div>
        ))}
      </div>
      {value.length === 0 && (
        <p className="text-[11px] text-muted-foreground">
          Si no seleccionas ningún miembro, el proyecto será visible para todos los empleados de la empresa.
        </p>
      )}
    </div>
  );
}
