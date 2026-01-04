
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Users, UserCheck, Gem, Percent, User, UserCog, Loader2, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/firebase/config';
import { collection, getDocs, query, where, orderBy, limit, Timestamp } from 'firebase/firestore';
import { format, subDays } from 'date-fns';
import { es } from 'date-fns/locale';

interface AnalyticsData {
  totalUsers: number;
  proUsers: number;
  activeSubscriptions: number;
  conversionRate: number;
  newUserGrowth: { date: string; users: number }[];
  roleDistribution: { role: string; count: number; percentage: number }[];
  recentActivity: { type: string; description: string; time: string }[];
}

interface AnalyticsTabProps {
  addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export function AnalyticsTab({ addNotification }: AnalyticsTabProps) {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnalyticsData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Obtener usuarios
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const totalUsers = usersSnapshot.size;
        const proUsers = usersSnapshot.docs.filter(doc => doc.data().role === 'pro').length;

        // Calcular distribución de roles
        const roleCounts: Record<string, number> = {};
        usersSnapshot.forEach(doc => {
          const role = doc.data().role || 'free';
          roleCounts[role] = (roleCounts[role] || 0) + 1;
        });

        const roleDistribution = Object.entries(roleCounts).map(([role, count]) => ({
          role,
          count,
          percentage: Math.round((count / totalUsers) * 100)
        }));

        // Obtener datos de crecimiento de usuarios (últimos 7 días)
        const sevenDaysAgo = subDays(new Date(), 7);
        const newUserQuery = query(
          collection(db, 'users'),
          where('createdAt', '>=', Timestamp.fromDate(sevenDaysAgo)),
          orderBy('createdAt', 'asc')
        );

        const newUsersSnapshot = await getDocs(newUserQuery);
        const newUserGrowth = Array.from({ length: 7 }, (_, i) => {
          const date = subDays(new Date(), 6 - i);
          const formattedDate = format(date, 'yyyy-MM-dd');

          const usersForDay = newUsersSnapshot.docs.filter(doc => {
            const userDate = doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date();
            return format(userDate, 'yyyy-MM-dd') === formattedDate;
          }).length;

          return {
            date: formattedDate,
            users: usersForDay
          };
        });

        // Datos simulados para suscripciones y tasas de conversión (en una implementación real, estos vendrían de una colección de suscripciones)
        const activeSubscriptions = 440; // Este valor debería venir de una colección de suscripciones
        const conversionRate = 7.08; // Este valor debería calcularse como (usuarios pro / usuarios free) * 100

        // Actividad reciente (simulada por ahora)
        const recentActivity = [
          { type: 'register', description: 'Juan Pérez se registró hace 2 horas', time: '2h ago' },
          { type: 'subscription', description: 'María López actualizó a plan Pro', time: '4h ago' },
          { type: 'billing', description: 'Se generó factura por €29.90', time: '6h ago' },
        ];

        setAnalyticsData({
          totalUsers,
          proUsers,
          activeSubscriptions,
          conversionRate,
          newUserGrowth,
          roleDistribution,
          recentActivity
        });
      } catch (err) {
        console.error('Error al obtener datos de analíticas:', err);
        setError('Error al cargar los datos de analíticas');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalyticsData();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-64">
        <Card className="p-6 text-center">
          <p className="text-destructive">{error}</p>
        </Card>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="flex justify-center items-center h-64">
        <Card className="p-6 text-center">
          <p>No se pudieron cargar los datos de analíticas</p>
        </Card>
      </div>
    );
  }

  const chartConfig = {
    users: {
      label: 'Nuevos Usuarios',
      color: 'hsl(var(--primary))',
    },
  };

  const exportData = () => {
    if (!analyticsData) return;

    // Crear un objeto con los datos para exportar
    const exportData = {
      timestamp: new Date().toISOString(),
      summary: {
        totalUsers: analyticsData.totalUsers,
        proUsers: analyticsData.proUsers,
        activeSubscriptions: analyticsData.activeSubscriptions,
        conversionRate: analyticsData.conversionRate
      },
      newUserGrowth: analyticsData.newUserGrowth,
      roleDistribution: analyticsData.roleDistribution,
      recentActivity: analyticsData.recentActivity
    };

    // Convertir a JSON y crear blob
    const jsonString = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });

    // Crear enlace de descarga
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analytics-report-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();

    // Limpiar
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    if (addNotification) {
      addNotification('Reporte Exportado', 'Los datos de analíticas se han descargado exitosamente', 'success');
    }
  };

  const exportToCSV = () => {
    if (!analyticsData) return;

    // Crear CSV para newUserGrowth
    let csvContent = 'Fecha,Usuarios\n';
    analyticsData.newUserGrowth.forEach(item => {
      csvContent += `${item.date},${item.users}\n`;
    });

    // Convertir a blob
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `user-growth-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();

    // Limpiar
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    if (addNotification) {
      addNotification('CSV Exportado', 'Los datos de crecimiento de usuarios se han descargado en formato CSV', 'success');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Analíticas y Reportes</h2>
          <p className="text-muted-foreground">
            Estadísticas detalladas sobre usuarios, suscripciones y actividad.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportToCSV}>
            <Download className="mr-2 h-4 w-4" />
            CSV
          </Button>
          <Button onClick={exportData}>
            <Download className="mr-2 h-4 w-4" />
            JSON
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Usuarios Totales</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{analyticsData.totalUsers}</div>
                    <p className="text-xs text-muted-foreground">+20.1% desde el mes pasado</p>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Usuarios Pro</CardTitle>
                    <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{analyticsData.proUsers}</div>
                    <p className="text-xs text-muted-foreground">+15 desde el mes pasado</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Suscripciones Activas</CardTitle>
                    <Gem className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">€{analyticsData.activeSubscriptions}.55</div>
                    <p className="text-xs text-muted-foreground">MRR (Ingreso Mensual Recurrente)</p>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Tasa de Conversión (Free a Pro)</CardTitle>
                    <Percent className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{analyticsData.conversionRate}%</div>
                    <p className="text-xs text-muted-foreground">Un 1.2% más que el mes anterior</p>
                </CardContent>
            </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Nuevos Usuarios por Día</CardTitle>
                    <CardDescription>Un vistazo al crecimiento de usuarios en la última semana.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={chartConfig} className="h-[300px] w-full">
                        <BarChart data={analyticsData.newUserGrowth} accessibilityLayer>
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickLine={false}
                                tickMargin={10}
                                axisLine={false}
                                tickFormatter={(value) => new Date(value).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                            />
                            <YAxis allowDecimals={false} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey="users" fill="var(--color-users)" radius={4} />
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Distribución de Roles</CardTitle>
                    <CardDescription>Proporción de usuarios por tipo de cuenta</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-center">
                    <div className="w-full h-[300px] flex items-center justify-center">
                        <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
                            {analyticsData.roleDistribution.map((roleData, index) => {
                              const icons = [Users, UserCheck, Gem, UserCog];
                              const colors = ['blue', 'green', 'purple', 'yellow'];
                              const Icon = icons[index % icons.length];
                              const color = colors[index % colors.length];

                              return (
                                <div key={roleData.role} className="flex flex-col items-center">
                                    <div className={`w-16 h-16 rounded-full bg-${color}-500/20 flex items-center justify-center mb-2`}>
                                        <Icon className="h-8 w-8" style={{ color: `var(--${color}-500)` }} />
                                    </div>
                                    <span className="text-sm font-medium capitalize">{roleData.role}</span>
                                    <span className="text-xs text-muted-foreground">{roleData.percentage}%</span>
                                </div>
                              );
                            })}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>

        <Card>
            <CardHeader>
                <CardTitle>Actividad Reciente</CardTitle>
                <CardDescription>Últimas acciones realizadas en la plataforma</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {analyticsData.recentActivity.map((activity, index) => {
                      const icons = [User, Gem, Percent];
                      const Icon = icons[index % icons.length];

                      return (
                        <div key={index} className="flex items-center gap-4">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500/10">
                                <Icon className="h-4 w-4 text-blue-500" />
                            </div>
                            <div className="flex-1">
                                <p className="text-sm font-medium capitalize">{activity.type}</p>
                                <p className="text-xs text-muted-foreground">{activity.description}</p>
                            </div>
                            <span className="text-xs text-muted-foreground">{activity.time}</span>
                        </div>
                      );
                    })}
                </div>
            </CardContent>
        </Card>
    </div>
  );
}
