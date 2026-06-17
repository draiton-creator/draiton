
'use client';

import { useState, useEffect, useContext } from 'react';
import { Button } from '@/components/ui/button';
import { PlusCircle, Loader2 } from 'lucide-react';
import { TaskKanbanBoard } from './task-kanban-board';
import { CreateTaskModal } from './create-task-modal';
import { EditTaskModal } from './edit-task-modal';
import type { Project } from '../proyectos/page';
import type { Task } from './types';
import { AuthContext } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { collection, query, where, onSnapshot, Timestamp, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

export default function TareasPage() {
    const { user } = useContext(AuthContext);
    const { toast } = useToast();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [users, setUsers] = useState<{ id: string; name: string; }[]>([]);

    // Separate loading states for each data source
    const [tasksLoading, setTasksLoading] = useState(true);
    const [projectsLoading, setProjectsLoading] = useState(true);
    const [usersLoading, setUsersLoading] = useState(true);

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);

    useEffect(() => {
        if (!user || !db) {
            setTasksLoading(false);
            setProjectsLoading(false);
            setUsersLoading(false);
            return;
        }

        let isMounted = true;

        const handleError = (error: any, type: string) => {
            if (isMounted) {
                console.error(`Error fetching ${type}: `, error);
                toast({ variant: 'destructive', title: 'Error', description: `No se pudieron cargar los ${type}. Revisa los permisos de Firestore.` });
            }
        };

        // Listener for tasks
        const allTasks = new Map<string, Task>();
        const isEmployee = user.role === 'employee';

        let tasksOwnedUnsubscribe: (() => void) | undefined;
        let tasksAssignedUnsubscribe: (() => void) | undefined;

        if (!isEmployee) {
            // Empresa: ver todas las tareas propias
            const tasksOwnedQuery = query(collection(db, 'tasks'), where('ownerId', '==', user.uid));
            tasksOwnedUnsubscribe = onSnapshot(tasksOwnedQuery, (tasksSnapshot) => {
                if (!isMounted) return;
                tasksSnapshot.docs.forEach(doc => {
                    const data = doc.data();
                    allTasks.set(doc.id, {
                        id: doc.id, ...data,
                        dueDate: data.dueDate ? (data.dueDate as Timestamp).toDate() : undefined,
                        createdAt: data.createdAt ? (data.createdAt as Timestamp).toDate() : new Date(),
                    } as Task);
                });
                setTasks(Array.from(allTasks.values()));
                setTasksLoading(false);
            }, (error) => {
                handleError(error, 'tareas propias');
                if (isMounted) setTasksLoading(false);
            });
        }

        // Empleados solo ven tareas asignadas a ellos
        const tasksAssignedQuery = query(
            collection(db, 'tasks'),
            where('assigneeId', '==', user.uid)
        );
        tasksAssignedUnsubscribe = onSnapshot(tasksAssignedQuery, (tasksSnapshot) => {
            if (!isMounted) return;
            tasksSnapshot.docs.forEach(doc => {
                const data = doc.data();
                allTasks.set(doc.id, {
                    id: doc.id, ...data,
                    dueDate: data.dueDate ? (data.dueDate as Timestamp).toDate() : undefined,
                    createdAt: data.createdAt ? (data.createdAt as Timestamp).toDate() : new Date(),
                } as Task);
            });
            setTasks(Array.from(allTasks.values()));
            if (isEmployee) setTasksLoading(false);
        }, (error) => {
            handleError(error, 'tareas asignadas');
            if (isEmployee && isMounted) setTasksLoading(false);
        });

        // Listener for projects
        // For employees, fetch projects from their company owner
        const ownerIdToQuery = user.role === 'employee' && user.companyOwnerId ? user.companyOwnerId : user.uid;
        const projectsQuery = query(collection(db, 'projects'), where('ownerId', '==', ownerIdToQuery));
        const projectsUnsubscribe = onSnapshot(projectsQuery, (projectsSnapshot) => {
            if (!isMounted) return;
            let fetchedProjects = projectsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project));
            // Si es empleado, solo mostrar proyectos donde está asignado explícitamente
            if (user.role === 'employee') {
                fetchedProjects = fetchedProjects.filter(project => project.memberIds?.includes(user.uid) ?? false);
            }
            setProjects(fetchedProjects);
            setProjectsLoading(false);
        }, (error) => {
            handleError(error, 'proyectos');
            if (isMounted) setProjectsLoading(false);
        });

        // Fetch users (only self initially, plus employees if company)
        const fetchUsers = async () => {
            if (!isMounted) return;
            setUsersLoading(true);
            const userList = new Map<string, { id: string; name: string; }>();

            try {
                // Add self
                userList.set(user.uid, { id: user.uid, name: user.displayName || 'Tú' });

                // If Empresa, fetch their employees
                if (user.role === 'empresa') {
                    const employeesQuery = query(collection(db, 'users'), where('companyOwnerId', '==', user.uid));
                    const employeesSnapshot = await getDocs(employeesQuery);

                    if (!isMounted) return;

                    employeesSnapshot.forEach(doc => {
                        userList.set(doc.id, { id: doc.id, name: doc.data().displayName || 'Empleado' });
                    });
                }
                setUsers(Array.from(userList.values()));

            } catch (error) {
                handleError(error, 'usuarios');
            } finally {
                if (isMounted) {
                    setUsersLoading(false);
                }
            }
        };
        fetchUsers();

        return () => {
            isMounted = false;
            tasksOwnedUnsubscribe?.();
            tasksAssignedUnsubscribe?.();
            projectsUnsubscribe();
        };

    }, [user, toast]);

    const loading = tasksLoading || projectsLoading || usersLoading;

    const handleEditTask = (task: Task) => {
        setTaskToEdit(task);
    }

    return (
        <>
            <CreateTaskModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                projects={projects}
                users={users}
            />
            {taskToEdit && (
                <EditTaskModal
                    isOpen={!!taskToEdit}
                    onClose={() => setTaskToEdit(null)}
                    task={taskToEdit}
                    projects={projects}
                    users={users}
                />
            )}
            <div className="space-y-8 animate-in fade-in slide-in-from-top-4 duration-700">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-1">
                        <h1 className="text-4xl font-black tracking-tight text-foreground">
                            Tareas <span className="text-primary/40 text-2xl font-light ml-2">Agiles</span>
                        </h1>
                        <p className="text-muted-foreground font-medium">
                            Gestión rápida y efectiva de tu flujo de trabajo diario.
                        </p>
                    </div>
                    <Button
                        size="lg"
                        onClick={() => setIsCreateModalOpen(true)}
                        className="shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all active:scale-95 font-bold rounded-2xl"
                    >
                        <PlusCircle className="mr-2 h-5 w-5" />
                        Añadir Tarea
                    </Button>
                </div>

                {loading ? (
                    <div className="flex flex-col justify-center items-center py-24 space-y-4">
                        <Loader2 className="h-12 w-12 animate-spin text-primary/20" />
                        <p className="text-sm font-medium text-muted-foreground animate-pulse">Sincronizando tareas...</p>
                    </div>
                ) : (
                    <div className="bg-background/50 rounded-3xl p-1 border border-transparent">
                        <TaskKanbanBoard
                            tasks={tasks}
                            projects={projects}
                            onEditTask={handleEditTask}
                        />
                    </div>
                )}
            </div>
        </>
    );
}
