'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Search, 
  MessageSquare, 
  Mail, 
  Calendar, 
  User, 
  FileText, 
  ChevronDown, 
  ChevronUp, 
  Send,
  Eye,
  CheckCircle,
  Clock,
  AlertCircle
} from 'lucide-react';
import { AuthContext } from '@/context/auth-context';
import { useContext } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  updateDoc, 
  doc, 
  serverTimestamp,
  getDocs,
  orderBy,
  limit
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

interface Ticket {
  id: string;
  subject: string;
  description: string;
  category: string;
  priority: 'baja' | 'media' | 'alta' | 'urgente';
  status: 'abierto' | 'en-progreso' | 'resuelto' | 'cerrado';
  date: string;
  user: string;
  email: string;
  userId: string;
  createdAt: Date;
  imageUrl?: string;
  responses?: TicketResponse[];
}

interface TicketResponse {
  id: string;
  message: string;
  sender: string;
  senderId: string;
  senderRole: string;
  timestamp: Date;
}

const categories = [
  { value: 'general', label: 'General' },
  { value: 'facturacion', label: 'Facturación' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'recursos-humanos', label: 'Recursos Humanos' },
  { value: 'funcionalidad', label: 'Funcionalidad' },
  { value: 'fiscalidad', label: 'Fiscalidad' },
  { value: 'seguridad', label: 'Seguridad' },
  { value: 'conexion', label: 'Conexiones' }
];

const priorities = [
  { value: 'baja', label: 'Baja', color: 'bg-blue-100 text-blue-800' },
  { value: 'media', label: 'Media', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'alta', label: 'Alta', color: 'bg-orange-100 text-orange-800' },
  { value: 'urgente', label: 'Urgente', color: 'bg-red-100 text-red-800' }
];

const statuses = [
  { value: 'abierto', label: 'Abierto', color: 'bg-blue-100 text-blue-800' },
  { value: 'en-progreso', label: 'En Progreso', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'resuelto', label: 'Resuelto', color: 'bg-green-100 text-green-800' },
  { value: 'cerrado', label: 'Cerrado', color: 'bg-red-100 text-red-800' }
];

export function TicketManagementTab({ addNotification }: { addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void }) {
  const { user: adminUser } = useContext(AuthContext);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [responseMessage, setResponseMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('todos');
  const [filterPriority, setFilterPriority] = useState('todos');
  const [filterCategory, setFilterCategory] = useState('todos');
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Cargar todos los tickets (no solo los del usuario)
  useEffect(() => {
    if (!adminUser || adminUser.role !== 'admin') {
      setLoading(false);
      return;
    }

    setLoading(true);

    // Consulta para obtener todos los tickets
    const q = query(
      collection(db, 'supportTickets'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ticketsData: Ticket[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        ticketsData.push({
          id: doc.id,
          subject: data.subject,
          description: data.description,
          category: data.category,
          priority: data.priority,
          status: data.status,
          date: data.createdAt?.toDate ? data.createdAt.toDate().toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          user: data.user || 'Usuario',
          email: data.email,
          userId: data.userId,
          imageUrl: data.imageUrl || null,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
          responses: data.responses || []
        });
      });

      setTickets(ticketsData);
      setLoading(false);
    }, (error) => {
      console.error("Error al cargar los tickets:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [adminUser]);

  const handleStatusChange = async (ticketId: string, newStatus: Ticket['status']) => {
    if (!adminUser) return;

    try {
      const ticketRef = doc(db, 'supportTickets', ticketId);
      await updateDoc(ticketRef, {
        status: newStatus,
        updatedAt: serverTimestamp()
      });

      // Actualizar localmente
      setTickets(prev => prev.map(ticket => 
        ticket.id === ticketId ? { ...ticket, status: newStatus } : ticket
      ));

      if (addNotification) {
        addNotification(
          'Estado Actualizado', 
          `El estado del ticket ha sido actualizado a ${newStatus}`, 
          'success'
        );
      }
    } catch (error) {
      console.error("Error al actualizar el estado del ticket:", error);
      if (addNotification) {
        addNotification(
          'Error', 
          'No se pudo actualizar el estado del ticket', 
          'error'
        );
      }
    }
  };

  const handleResponseSubmit = async () => {
    if (!selectedTicket || !responseMessage.trim() || !adminUser) return;

    try {
      const ticketRef = doc(db, 'supportTickets', selectedTicket.id);
      
      // Obtener los datos actuales del ticket
      const ticketSnapshot = await getDocs(query(collection(db, 'supportTickets'), where('__name__', '==', selectedTicket.id)));
      const currentTicket = ticketSnapshot.docs[0]?.data();
      
      const currentResponses = currentTicket?.responses || [];
      
      // Añadir la nueva respuesta
      const newResponse = {
        id: Date.now().toString(),
        message: responseMessage,
        sender: adminUser.displayName || adminUser.email || 'Administrador',
        senderId: adminUser.uid,
        senderRole: 'admin',
        timestamp: new Date()
      };
      
      const updatedResponses = [...currentResponses, newResponse];
      
      await updateDoc(ticketRef, {
        responses: updatedResponses,
        status: 'en-progreso', // Cambiar estado a en progreso cuando se responde
        updatedAt: serverTimestamp()
      });

      // Actualizar localmente
      setTickets(prev => prev.map(ticket => 
        ticket.id === selectedTicket.id 
          ? { ...ticket, status: 'en-progreso', responses: updatedResponses } 
          : ticket
      ));
      
      if (selectedTicket.status !== 'en-progreso') {
        setSelectedTicket(prev => 
          prev ? { ...prev, status: 'en-progreso', responses: updatedResponses } : null
        );
      }

      setResponseMessage('');
      
      if (addNotification) {
        addNotification(
          'Respuesta Enviada', 
          'La respuesta ha sido enviada al usuario correctamente', 
          'success'
        );
      }
    } catch (error) {
      console.error("Error al enviar la respuesta:", error);
      if (addNotification) {
        addNotification(
          'Error', 
          'No se pudo enviar la respuesta', 
          'error'
        );
      }
    }
  };

  // Filtrar tickets según criterios
  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          ticket.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          ticket.user.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === 'todos' || ticket.status === filterStatus;
    const matchesPriority = filterPriority === 'todos' || ticket.priority === filterPriority;
    const matchesCategory = filterCategory === 'todos' || ticket.category === filterCategory;

    return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
  });

  // Calcular tickets paginados
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentTickets = filteredTickets.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredTickets.length / itemsPerPage);

  const getPriorityColor = (priority: string) => {
    return priorities.find(p => p.value === priority)?.color || 'bg-gray-100 text-gray-800';
  };

  const getStatusColor = (status: string) => {
    return statuses.find(s => s.value === status)?.color || 'bg-gray-100 text-gray-800';
  };

  const getCategoryLabel = (category: string) => {
    return categories.find(c => c.value === category)?.label || category;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Gestión de Tickets de Soporte</h2>
        <p className="text-muted-foreground">
          Revisa y responde a los tickets de soporte enviados por los usuarios.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
          <CardDescription>
            Filtra los tickets por diferentes criterios
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar tickets..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Filtrar por estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los estados</SelectItem>
                {statuses.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger>
                <SelectValue placeholder="Filtrar por prioridad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas las prioridades</SelectItem>
                {priorities.map((priority) => (
                  <SelectItem key={priority.value} value={priority.value}>
                    {priority.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Filtrar por categoría" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas las categorías</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.value} value={category.value}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={itemsPerPage.toString()} onValueChange={(value) => {
              setItemsPerPage(Number(value));
              setCurrentPage(1); // Resetear a la primera página al cambiar el tamaño
            }}>
              <SelectTrigger>
                <SelectValue placeholder="Elementos por página" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10 por página</SelectItem>
                <SelectItem value="30">30 por página</SelectItem>
                <SelectItem value="50">50 por página</SelectItem>
                <SelectItem value="100">100 por página</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Tickets ({filteredTickets.length})</CardTitle>
              <CardDescription>
                Lista de tickets de soporte recibidos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredTickets.length === 0 ? (
                  <div className="text-center py-8">
                    <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground" />
                    <h3 className="mt-4 text-lg font-medium">No hay tickets</h3>
                    <p className="mt-2 text-muted-foreground">
                      {searchTerm ? 'No hay tickets que coincidan con tu búsqueda.' : 'No se han recibido tickets de soporte aún.'}
                    </p>
                  </div>
                ) : (
                  <>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Asunto</TableHead>
                          <TableHead>Usuario</TableHead>
                          <TableHead>Fecha</TableHead>
                          <TableHead>Prioridad</TableHead>
                          <TableHead>Estado</TableHead>
                          <TableHead>Acciones</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {currentTickets.map((ticket) => (
                          <TableRow key={ticket.id}>
                            <TableCell className="font-medium">
                              <Badge variant="outline">{ticket.id.substring(0, 8)}...</Badge>
                            </TableCell>
                            <TableCell className="font-medium">{ticket.subject}</TableCell>
                            <TableCell>{ticket.user}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span>{ticket.date}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge className={getPriorityColor(ticket.priority)}>
                                {priorities.find(p => p.value === ticket.priority)?.label}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <span className={getStatusColor(ticket.status) + " px-2 py-1 rounded inline-flex items-center"}>
                                {statuses.find(s => s.value === ticket.status)?.label}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Select
                                value={ticket.status}
                                onValueChange={(value) => handleStatusChange(ticket.id, value as Ticket['status'])}
                              >
                                <SelectTrigger className="h-7 w-32">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {statuses.map((status) => (
                                    <SelectItem key={status.value} value={status.value}>
                                      <span className={status.color + " px-2 py-1 rounded"}>
                                        {status.label}
                                      </span>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedTicket(ticket)}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                Ver
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>

                    {/* Controles de paginación */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between mt-6">
                        <div className="text-sm text-muted-foreground">
                          Mostrando {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredTickets.length)} de {filteredTickets.length} tickets
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                          >
                            Anterior
                          </Button>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                              let pageNum;
                              if (totalPages <= 5) {
                                pageNum = i + 1;
                              } else if (currentPage <= 3) {
                                pageNum = i + 1;
                              } else if (currentPage >= totalPages - 2) {
                                pageNum = totalPages - 4 + i;
                              } else {
                                pageNum = currentPage - 2 + i;
                              }

                              return (
                                <Button
                                  key={pageNum}
                                  variant={currentPage === pageNum ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => setCurrentPage(pageNum)}
                                  className={currentPage === pageNum ? "bg-primary" : ""}
                                >
                                  {pageNum}
                                </Button>
                              );
                            })}
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                          >
                            Siguiente
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          {selectedTicket ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{selectedTicket.subject}</span>
                      <Badge className={getPriorityColor(selectedTicket.priority)}>
                        {priorities.find(p => p.value === selectedTicket.priority)?.label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge className={getStatusColor(selectedTicket.status)}>
                        {statuses.find(s => s.value === selectedTicket.status)?.label}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {selectedTicket.date}
                      </span>
                    </div>
                  </div>
                </CardTitle>
                <CardDescription>
                  Ticket #{selectedTicket.id.substring(0, 8)}... de {selectedTicket.user}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-1">Categoría</h4>
                    <p className="text-sm">{getCategoryLabel(selectedTicket.category)}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-1">Descripción</h4>
                    <p className="text-sm">{selectedTicket.description}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-1">Contacto</h4>
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedTicket.email}</span>
                    </div>
                  </div>
                  
                  {selectedTicket.imageUrl && (
                    <div>
                      <h4 className="font-medium mb-1">Imagen Adjunta</h4>
                      <a
                        href={selectedTicket.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        <img
                          src={selectedTicket.imageUrl}
                          alt="Imagen adjunta al ticket"
                          className="max-h-40 rounded-md object-contain border hover:opacity-90 transition-opacity"
                        />
                      </a>
                    </div>
                  )}
                  
                  <div>
                    <h4 className="font-medium mb-2">Respuestas</h4>
                    <div className="max-h-60 overflow-y-auto pr-2 space-y-3">
                      {selectedTicket.responses && selectedTicket.responses.length > 0 ? (
                        selectedTicket.responses.map((response) => (
                          <div 
                            key={response.id} 
                            className={`p-3 rounded-md ${
                              response.senderRole === 'admin' 
                                ? 'bg-blue-50 border-l-4 border-blue-500' 
                                : 'bg-muted'
                            }`}
                          >
                            <div className="flex justify-between items-start mb-1">
                              <span className="font-medium text-sm">
                                {response.sender} {response.senderRole === 'admin' && '(Admin)'}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {response.timestamp.toLocaleString()}
                              </span>
                            </div>
                            <p className="text-sm">{response.message}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground italic">Aún no hay respuestas</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t">
                    <h4 className="font-medium mb-2">Responder al ticket</h4>
                    <div className="space-y-3">
                      <Textarea
                        placeholder="Escribe tu respuesta aquí..."
                        value={responseMessage}
                        onChange={(e) => setResponseMessage(e.target.value)}
                        rows={3}
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={handleResponseSubmit}
                          disabled={!responseMessage.trim()}
                          className="w-full"
                        >
                          <Send className="h-4 w-4 mr-2" />
                          Enviar Respuesta
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => handleStatusChange(selectedTicket.id, 'resuelto')}
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Resolver
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Detalle del Ticket</CardTitle>
                <CardDescription>
                  Selecciona un ticket para ver los detalles y responder
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">Ningún ticket seleccionado</h3>
                  <p className="text-sm text-muted-foreground">
                    Haz clic en "Ver" en alguno de los tickets de la lista para ver los detalles y responder.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}