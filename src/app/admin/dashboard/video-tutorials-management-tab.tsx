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
  Play, 
  Clock, 
  Eye, 
  ThumbsUp, 
  Filter, 
  Calendar, 
  User, 
  Video, 
  Plus, 
  Edit, 
  Trash2, 
  Upload,
  X
} from 'lucide-react';
import { AuthContext } from '@/context/auth-context';
import { useContext } from 'react';
import { 
  collection, 
  query, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  orderBy
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

interface Tutorial {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory: string;
  tags: string[];
  views: number;
  likes: number;
  date: string;
  duration: number; // in minutes
  thumbnail: string;
  videoUrl: string;
  youtubeId: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  createdAt: Date;
  updatedAt: Date;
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

const levels = [
  { value: 'beginner', label: 'Principiante', color: 'bg-blue-100 text-blue-800' },
  { value: 'intermediate', label: 'Intermedio', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'advanced', label: 'Avanzado', color: 'bg-red-100 text-red-800' }
];

export function VideoTutorialsManagementTab({ addNotification }: { addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void }) {
  const { user: adminUser } = useContext(AuthContext);
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [selectedTutorial, setSelectedTutorial] = useState<Tutorial | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterLevel, setFilterLevel] = useState('all');
  const [loading, setLoading] = useState(true);
  
  // Form state for creating/editing
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'general',
    subcategory: '',
    tags: '',
    duration: 5,
    thumbnail: '',
    videoUrl: '',
    youtubeId: '',
    level: 'beginner' as 'beginner' | 'intermediate' | 'advanced'
  });

  // Load tutorials
  useEffect(() => {
    if (!adminUser || adminUser.role !== 'admin') {
      setLoading(false);
      return;
    }

    setLoading(true);

    const q = query(
      collection(db, 'videoTutorials'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tutorialsData: Tutorial[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        tutorialsData.push({
          id: doc.id,
          title: data.title,
          description: data.description,
          category: data.category,
          subcategory: data.subcategory,
          tags: data.tags || [],
          views: data.views || 0,
          likes: data.likes || 0,
          date: data.createdAt?.toDate ? data.createdAt.toDate().toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          duration: data.duration || 5,
          thumbnail: data.thumbnail,
          videoUrl: data.videoUrl,
          youtubeId: data.youtubeId,
          level: data.level || 'beginner',
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date()
        });
      });

      setTutorials(tutorialsData);
      setLoading(false);
    }, (error) => {
      console.error("Error al cargar los tutoriales:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [adminUser]);

  const handleCreateTutorial = async () => {
    if (!adminUser) return;

    try {
      // Parse tags from comma-separated string
      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);

      const newTutorial = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        subcategory: formData.subcategory,
        tags: tagsArray,
        views: 0,
        likes: 0,
        duration: formData.duration,
        thumbnail: formData.thumbnail,
        videoUrl: formData.videoUrl,
        youtubeId: formData.youtubeId,
        level: formData.level,
        author: adminUser.displayName || adminUser.email || 'Admin',
        authorId: adminUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(db, 'videoTutorials'), newTutorial);

      if (addNotification) {
        addNotification(
          'Tutorial Creado', 
          `El tutorial "${formData.title}" ha sido creado exitosamente`, 
          'success'
        );
      }

      // Reset form and close modal
      setFormData({
        title: '',
        description: '',
        category: 'general',
        subcategory: '',
        tags: '',
        duration: 5,
        thumbnail: '',
        videoUrl: '',
        youtubeId: '',
        level: 'beginner'
      });
      setIsCreating(false);
    } catch (error) {
      console.error("Error al crear el tutorial:", error);
      if (addNotification) {
        addNotification(
          'Error', 
          'No se pudo crear el tutorial', 
          'error'
        );
      }
    }
  };

  const handleUpdateTutorial = async () => {
    if (!selectedTutorial || !adminUser) return;

    try {
      // Parse tags from comma-separated string
      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);

      const updatedTutorial = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        subcategory: formData.subcategory,
        tags: tagsArray,
        duration: formData.duration,
        thumbnail: formData.thumbnail,
        videoUrl: formData.videoUrl,
        youtubeId: formData.youtubeId,
        level: formData.level,
        updatedAt: serverTimestamp()
      };

      const tutorialRef = doc(db, 'videoTutorials', selectedTutorial.id);
      await updateDoc(tutorialRef, updatedTutorial);

      if (addNotification) {
        addNotification(
          'Tutorial Actualizado', 
          `El tutorial "${formData.title}" ha sido actualizado exitosamente`, 
          'success'
        );
      }

      // Reset form and close modal
      setFormData({
        title: '',
        description: '',
        category: 'general',
        subcategory: '',
        tags: '',
        duration: 5,
        thumbnail: '',
        videoUrl: '',
        youtubeId: '',
        level: 'beginner'
      });
      setIsEditing(false);
      setSelectedTutorial(null);
    } catch (error) {
      console.error("Error al actualizar el tutorial:", error);
      if (addNotification) {
        addNotification(
          'Error', 
          'No se pudo actualizar el tutorial', 
          'error'
        );
      }
    }
  };

  const handleDeleteTutorial = async (id: string, title: string) => {
    if (!adminUser) return;

    if (!window.confirm(`¿Estás seguro de que quieres eliminar el tutorial "${title}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'videoTutorials', id));

      if (addNotification) {
        addNotification(
          'Tutorial Eliminado', 
          `El tutorial "${title}" ha sido eliminado exitosamente`, 
          'success'
        );
      }
    } catch (error) {
      console.error("Error al eliminar el tutorial:", error);
      if (addNotification) {
        addNotification(
          'Error', 
          'No se pudo eliminar el tutorial', 
          'error'
        );
      }
    }
  };

  const handleEditClick = (tutorial: Tutorial) => {
    setSelectedTutorial(tutorial);
    setFormData({
      title: tutorial.title,
      description: tutorial.description,
      category: tutorial.category,
      subcategory: tutorial.subcategory,
      tags: tutorial.tags.join(', '),
      duration: tutorial.duration,
      thumbnail: tutorial.thumbnail,
      videoUrl: tutorial.videoUrl,
      youtubeId: tutorial.youtubeId,
      level: tutorial.level
    });
    setIsEditing(true);
  };

  // Filter tutorials based on criteria
  const filteredTutorials = tutorials.filter(tutorial => {
    const matchesSearch = tutorial.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          tutorial.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          tutorial.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = filterCategory === 'all' || tutorial.category === filterCategory;
    const matchesLevel = filterLevel === 'all' || tutorial.level === filterLevel;

    return matchesSearch && matchesCategory && matchesLevel;
  });

  const getLevelColor = (level: string) => {
    return levels.find(l => l.value === level)?.color || 'bg-gray-100 text-gray-800';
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
        <h2 className="text-2xl font-bold tracking-tight">Gestión de Tutoriales en Video</h2>
        <p className="text-muted-foreground">
          Crea, edita y gestiona los tutoriales en video para los usuarios.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar tutoriales..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={() => setIsCreating(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Tutorial
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
          <CardDescription>
            Filtra los tutoriales por categoría o nivel
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filtrar por categoría" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las categorías</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.value} value={category.value}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterLevel} onValueChange={setFilterLevel}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filtrar por nivel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los niveles</SelectItem>
                {levels.map((level) => (
                  <SelectItem key={level.value} value={level.value}>
                    {level.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tutoriales ({filteredTutorials.length})</CardTitle>
          <CardDescription>
            Lista de todos los tutoriales en video
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredTutorials.length === 0 ? (
            <div className="text-center py-12">
              <Video className="h-12 w-12 mx-auto text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">No hay tutoriales</h3>
              <p className="mt-2 text-muted-foreground">
                {searchTerm ? 'No hay tutoriales que coincidan con tu búsqueda.' : 'Aún no has creado ningún tutorial.'}
              </p>
              <Button 
                className="mt-4" 
                onClick={() => setIsCreating(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Crear Primer Tutorial
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Título</TableHead>
                  <TableHead>Categoría</TableHead>
                  <TableHead>Nivel</TableHead>
                  <TableHead>Duración</TableHead>
                  <TableHead>Vistas</TableHead>
                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTutorials.map((tutorial) => (
                  <TableRow key={tutorial.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <div className="bg-muted rounded-md p-2">
                          <Play className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                          <div>{tutorial.title}</div>
                          <div className="text-sm text-muted-foreground truncate max-w-xs">
                            {tutorial.description}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {getCategoryLabel(tutorial.category)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getLevelColor(tutorial.level)}>
                        {levels.find(l => l.value === tutorial.level)?.label}
                      </Badge>
                    </TableCell>
                    <TableCell>{tutorial.duration} min</TableCell>
                    <TableCell>{tutorial.views}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditClick(tutorial)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteTutorial(tutorial.id, tutorial.title)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Modal for creating/editing tutorials */}
      {(isCreating || isEditing) && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>
                  {isEditing ? 'Editar Tutorial' : 'Crear Nuevo Tutorial'}
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsCreating(false);
                    setIsEditing(false);
                    setSelectedTutorial(null);
                    setFormData({
                      title: '',
                      description: '',
                      category: 'general',
                      subcategory: '',
                      tags: '',
                      duration: 5,
                      thumbnail: '',
                      videoUrl: '',
                      youtubeId: '',
                      level: 'beginner'
                    });
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <CardDescription>
                {isEditing 
                  ? 'Actualiza la información del tutorial' 
                  : 'Completa la información para crear un nuevo tutorial'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Título *</label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    placeholder="Título del tutorial"
                  />
                </div>
                
                <div>
                  <label className="text-sm font-medium">Descripción *</label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Descripción del tutorial"
                    rows={3}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Categoría *</label>
                    <Select 
                      value={formData.category} 
                      onValueChange={(value) => setFormData({...formData, category: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category.value} value={category.value}>
                            {category.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">Nivel *</label>
                    <Select 
                      value={formData.level} 
                      onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') => setFormData({...formData, level: value})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {levels.map((level) => (
                          <SelectItem key={level.value} value={level.value}>
                            {level.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Duración (minutos)</label>
                    <Input
                      type="number"
                      value={formData.duration}
                      onChange={(e) => setFormData({...formData, duration: parseInt(e.target.value) || 5})}
                      placeholder="Duración en minutos"
                    />
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">ID de YouTube</label>
                    <Input
                      value={formData.youtubeId}
                      onChange={(e) => setFormData({...formData, youtubeId: e.target.value})}
                      placeholder="ID del video en YouTube"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium">Tags (separados por coma)</label>
                  <Input
                    value={formData.tags}
                    onChange={(e) => setFormData({...formData, tags: e.target.value})}
                    placeholder="ej: facturacion, verifactu, inicio"
                  />
                </div>
                
                <div>
                  <label className="text-sm font-medium">URL del Video</label>
                  <Input
                    value={formData.videoUrl}
                    onChange={(e) => setFormData({...formData, videoUrl: e.target.value})}
                    placeholder="URL del video (opcional)"
                  />
                </div>
                
                <div>
                  <label className="text-sm font-medium">URL de la Miniatura</label>
                  <Input
                    value={formData.thumbnail}
                    onChange={(e) => setFormData({...formData, thumbnail: e.target.value})}
                    placeholder="URL de la imagen miniatura (opcional)"
                  />
                </div>
                
                <div className="flex justify-end gap-2 pt-4">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setIsCreating(false);
                      setIsEditing(false);
                      setSelectedTutorial(null);
                      setFormData({
                        title: '',
                        description: '',
                        category: 'general',
                        subcategory: '',
                        tags: '',
                        duration: 5,
                        thumbnail: '',
                        videoUrl: '',
                        youtubeId: '',
                        level: 'beginner'
                      });
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button 
                    onClick={isEditing ? handleUpdateTutorial : handleCreateTutorial}
                  >
                    {isEditing ? 'Actualizar Tutorial' : 'Crear Tutorial'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}