
'use client';

import { useState, useEffect, useContext } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { PlusCircle, Facebook, Instagram, Linkedin, MessageSquare } from 'lucide-react';
import { CreatePostModal } from './create-post-modal';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { AuthContext } from '@/context/auth-context';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

type ScheduledPost = {
  id: string;
  date: Date;
  content: string;
  platform: 'facebook' | 'instagram' | 'linkedin';
  hashtags?: string[];
  callToAction?: string;
  imageUrl?: string;
  status: string;
  createdAt: Date;
}

type HistoricalPost = {
  id: string;
  date: Date;
  content: string;
  platform: 'facebook' | 'instagram' | 'linkedin';
  hashtags?: string[];
  callToAction?: string;
  imageUrl?: string;
  status: string;
  createdAt: Date;
}

const PlatformIcon = ({ platform }: { platform: ScheduledPost['platform']}) => {
    switch(platform) {
        case 'facebook': return <Facebook className="h-4 w-4 text-blue-600" />;
        case 'instagram': return <Instagram className="h-4 w-4 text-pink-500" />;
        case 'linkedin': return <Linkedin className="h-4 w-4 text-blue-800" />;
    }
}

export default function RedesSocialesPage() {
  const { user } = useContext(AuthContext);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [historicalPosts, setHistoricalPosts] = useState<HistoricalPost[]>([]);
  const [selectedHistoricalPost, setSelectedHistoricalPost] = useState<HistoricalPost | null>(null);

  // Cargar publicaciones programadas desde Firebase
  useEffect(() => {
    if (!user) return;

    const postsQuery = query(collection(db, 'scheduledPosts'), where('ownerId', '==', user.uid));

    const unsubscribe = onSnapshot(postsQuery, (snapshot) => {
      const postsList: ScheduledPost[] = [];

      snapshot.docs.forEach(doc => {
        const data = doc.data();
        const basePost = {
          id: doc.id,
          content: data.content,
          hashtags: data.hashtags || [],
          callToAction: data.callToAction || '',
          imageUrl: data.imageUrl || '',
          status: data.status || 'scheduled',
          createdAt: data.createdAt ? data.createdAt.toDate() : new Date(),
          date: data.scheduledAt ? data.scheduledAt.toDate() : new Date(), // Usar scheduledAt como fecha
        };

        // Crear entradas separadas para cada plataforma donde esté programado el post
        if (data.platforms?.facebook) {
          postsList.push({ ...basePost, platform: 'facebook' });
        }
        if (data.platforms?.instagram) {
          postsList.push({ ...basePost, platform: 'instagram' });
        }
        if (data.platforms?.linkedin) {
          postsList.push({ ...basePost, platform: 'linkedin' });
        }

        // Si no hay plataformas específicas o no se especificó ninguna, crear una entrada por defecto
        if (!data.platforms || (!data.platforms.facebook && !data.platforms.instagram && !data.platforms.linkedin)) {
          postsList.push({ ...basePost, platform: 'facebook' }); // Valor por defecto
        }
      });

      setPosts(postsList);
    });

    return () => unsubscribe();
  }, [user]);

  // Cargar historial de publicaciones (posts ya publicados o pasados)
  useEffect(() => {
    if (!user) return;

    // Query para posts cuya fecha programada ya pasó.
    const historicalPostsQuery = query(
      collection(db, 'scheduledPosts'), 
      where('ownerId', '==', user.uid),
      where('scheduledAt', '<=', new Date()) // Filtro para posts "históricos"
    );

    const unsubscribe = onSnapshot(historicalPostsQuery, (snapshot) => {
      const historicalPostsList: HistoricalPost[] = [];

      snapshot.docs.forEach(doc => {
        const data = doc.data();
        const basePost = {
          id: doc.id,
          content: data.content,
          hashtags: data.hashtags || [],
          callToAction: data.callToAction || '',
          imageUrl: data.imageUrl || '',
          status: data.status || 'published', // O usar el status real si existe
          createdAt: data.createdAt ? data.createdAt.toDate() : new Date(),
          date: data.scheduledAt ? data.scheduledAt.toDate() : new Date(), 
        };

        // Similar al otro useEffect, creamos una entrada por plataforma
        if (data.platforms?.facebook) {
          historicalPostsList.push({ ...basePost, platform: 'facebook' });
        }
        if (data.platforms?.instagram) {
          historicalPostsList.push({ ...basePost, platform: 'instagram' });
        }
        if (data.platforms?.linkedin) {
          historicalPostsList.push({ ...basePost, platform: 'linkedin' });
        }
        if (!data.platforms || (!data.platforms.facebook && !data.platforms.instagram && !data.platforms.linkedin)) {
           historicalPostsList.push({ ...basePost, platform: 'facebook' }); // Valor por defecto
        }
      });

      // Ordenar por fecha más reciente primero
      historicalPostsList.sort((a, b) => b.date.getTime() - a.date.getTime());

      setHistoricalPosts(historicalPostsList);
    });

    return () => unsubscribe();
  }, [user]);

  const postsForDay = (day: Date) => {
    return posts.filter(post => post.date.toDateString() === day.toDateString());
  }

  // Función para reutilizar una publicación del historial
  const reusePost = (post: HistoricalPost) => {
    // Abrir el modal con los datos de la publicación prellenados
    // Para esto, necesitamos pasar los datos al modal
    console.log("Reutilizando publicación:", post);
    setIsModalOpen(true);
  };

  return (
    <div className="flex flex-col">
      <CreatePostModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={selectedHistoricalPost ? {
          content: selectedHistoricalPost.content,
          hashtags: selectedHistoricalPost.hashtags || [],
          callToAction: selectedHistoricalPost.callToAction || '',
          imageUrl: selectedHistoricalPost.imageUrl || null
        } : undefined}
      />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
                 <h1 className="text-3xl font-bold">Gestión de Redes Sociales</h1>
                <p className="text-muted-foreground">
                    Planifica, crea y programa tu contenido para todas tus redes.
                </p>
            </div>
            <Button onClick={() => setIsModalOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Crear Publicación
            </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Calendario de Publicaciones</CardTitle>
                    </CardHeader>
                    <CardContent className="flex justify-center">
                        <Calendar
                            mode="single"
                            selected={date}
                            onSelect={setDate}
                            className="p-0"
                            // Añadir estilos personalizados para mejorar la presentación
                            classNames={{
                              months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                              month: "space-y-4",
                              caption: "flex justify-between items-center",
                              caption_label: "text-sm font-medium",
                              nav: "space-x-1 flex items-center",
                              nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
                              nav_button_previous: "",
                              nav_button_next: "",
                              table: "w-full border-collapse",
                              head_row: "flex",
                              head_cell: "w-9 font-normal text-[0.8rem]",
                              row: "flex w-full mt-2",
                              cell: "h-9 w-9 text-center p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                              day: "relative h-9 w-9 p-0 text-sm",
                              day_range_end: "day-range-end",
                              day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                              day_today: "bg-accent text-accent-foreground",
                              day_outside: "day-outside text-muted-foreground opacity-50",
                              day_disabled: "text-muted-foreground opacity-50",
                              day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
                              day_hidden: "invisible",
                            }}
                            components={{
                                DayContent: ({ date }) => {
                                    const dayPosts = postsForDay(date);
                                    return (
                                        <div className="relative w-full h-full flex items-center justify-center">
                                            <span>{date.getDate()}</span>
                                            {dayPosts.length > 0 && (
                                                <Popover>
                                                    <PopoverTrigger asChild>
                                                        <div className="absolute bottom-1 flex gap-1">
                                                            {dayPosts.slice(0,3).map(p => <div key={p.id} className="h-1.5 w-1.5 rounded-full bg-primary" />)}
                                                        </div>
                                                    </PopoverTrigger>
                                                    <PopoverContent className="w-60">
                                                        <div className="font-semibold text-sm mb-2">
                                                            Publicaciones para {date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}:
                                                        </div>
                                                        <div className="space-y-2">
                                                            {dayPosts.map(p => (
                                                                <div key={p.id} className="flex items-start gap-2 text-xs">
                                                                    <PlatformIcon platform={p.platform} />
                                                                    <p className="truncate">{p.content}</p>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </PopoverContent>
                                                </Popover>
                                            )}
                                        </div>
                                    )
                                }
                            }}
                        />
                    </CardContent>
                </Card>
            </div>
             <div className="lg:col-span-1 space-y-4">
                 <Card>
                    <CardHeader>
                        <CardTitle>Cuentas Conectadas</CardTitle>
                         <CardDescription>
                            Las cuentas que conectes aparecerán aquí.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                       <p className="text-sm text-muted-foreground">Aún no has conectado ninguna cuenta.</p>
                    </CardContent>
                    <CardFooter>
                        <Button variant="outline" className="w-full" asChild>
                            <Link href="/dashboard/conexiones">Gestionar Conexiones</Link>
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </div>

        {/* Sección de Historial de Publicaciones */}
        <div className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle>Historial de Publicaciones</CardTitle>
              <CardDescription>
                Publicaciones anteriores que puedes reutilizar o tomar como referencia.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {historicalPosts.length > 0 ? (
                <div className="space-y-4">
                  {historicalPosts.map((post) => (
                    <div key={post.id} className="flex items-start gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex-shrink-0">
                        <div className="p-2 rounded-full bg-primary/10">
                          <PlatformIcon platform={post.platform} />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium truncate">{post.content.substring(0, 50)}{post.content.length > 50 ? '...' : ''}</h4>
                          <Badge variant="secondary" className="text-xs">
                            {post.platform.toUpperCase()}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                          {post.content}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span>Fecha: {post.date.toLocaleDateString('es-ES')}</span>
                          {post.hashtags && post.hashtags.length > 0 && (
                            <span>Hashtags: {post.hashtags.join(' ')}</span>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          // Lógica para reutilizar la publicación - abrir modal con datos prellenados
                          setSelectedHistoricalPost(post);
                          setIsModalOpen(true);
                        }}
                      >
                        Reutilizar
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquare className="mx-auto h-10 w-10 mb-2 opacity-50" />
                  <p>No hay publicaciones anteriores en el historial.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
