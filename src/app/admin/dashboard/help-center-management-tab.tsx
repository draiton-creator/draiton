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
  FileText, 
  BookOpen, 
  Clock, 
  Eye, 
  ThumbsUp, 
  Filter, 
  Calendar, 
  User, 
  Plus, 
  Edit, 
  Trash2, 
  X,
  CheckCircle,
  AlertCircle,
  MessageSquare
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

interface Article {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory: string;
  tags: string[];
  views: number;
  likes: number;
  date: string;
  readTime: number; // in minutes
  content: string;
  featured: boolean;
  status: 'draft' | 'published' | 'archived';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  author: string;
  authorId: string;
  createdAt: Date;
  updatedAt: Date;
}

const categories = [
  { value: 'getting-started', label: 'Primeros Pasos' },
  { value: 'billing', label: 'Facturación' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'hr', label: 'Recursos Humanos' },
  { value: 'security', label: 'Seguridad' },
  { value: 'integrations', label: 'Integraciones' },
  { value: 'general', label: 'General' },
  { value: 'troubleshooting', label: 'Solución de Problemas' }
];

const statuses = [
  { value: 'draft', label: 'Borrador', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'published', label: 'Publicado', color: 'bg-green-100 text-green-800' },
  { value: 'archived', label: 'Archivado', color: 'bg-gray-100 text-gray-800' }
];

const difficulties = [
  { value: 'beginner', label: 'Principiante', color: 'bg-blue-100 text-blue-800' },
  { value: 'intermediate', label: 'Intermedio', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'advanced', label: 'Avanzado', color: 'bg-red-100 text-red-800' }
];

export function HelpCenterManagementTab({ addNotification }: { addNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void }) {
  const { user: adminUser } = useContext(AuthContext);
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [loading, setLoading] = useState(true);
  
  // Form state for creating/editing
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'general',
    subcategory: '',
    tags: '',
    readTime: 5,
    content: '',
    featured: false,
    status: 'draft' as 'draft' | 'published' | 'archived',
    difficulty: 'beginner' as 'beginner' | 'intermediate' | 'advanced'
  });

  // Load articles
  useEffect(() => {
    if (!adminUser || adminUser.role !== 'admin') {
      setLoading(false);
      return;
    }

    setLoading(true);

    const q = query(
      collection(db, 'helpArticles'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const articlesData: Article[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        articlesData.push({
          id: doc.id,
          title: data.title,
          description: data.description,
          category: data.category,
          subcategory: data.subcategory,
          tags: data.tags || [],
          views: data.views || 0,
          likes: data.likes || 0,
          date: data.createdAt?.toDate ? data.createdAt.toDate().toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          readTime: data.readTime || 5,
          content: data.content || '',
          featured: data.featured || false,
          status: data.status || 'draft',
          difficulty: data.difficulty || 'beginner',
          author: data.author || 'Admin',
          authorId: data.authorId,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date()
        });
      });

      setArticles(articlesData);
      setLoading(false);
    }, (error) => {
      console.error("Error al cargar los artículos:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [adminUser]);

  const handleCreateArticle = async () => {
    if (!adminUser) return;

    try {
      // Parse tags from comma-separated string
      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);

      const newArticle = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        subcategory: formData.subcategory,
        tags: tagsArray,
        views: 0,
        likes: 0,
        readTime: formData.readTime,
        content: formData.content,
        featured: formData.featured,
        status: formData.status,
        difficulty: formData.difficulty,
        author: adminUser.displayName || adminUser.email || 'Admin',
        authorId: adminUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(db, 'helpArticles'), newArticle);

      if (addNotification) {
        addNotification(
          'Artículo Creado', 
          `El artículo "${formData.title}" ha sido creado exitosamente`, 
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
        readTime: 5,
        content: '',
        featured: false,
        status: 'draft',
        difficulty: 'beginner'
      });
      setIsCreating(false);
    } catch (error) {
      console.error("Error al crear el artículo:", error);
      if (addNotification) {
        addNotification(
          'Error', 
          'No se pudo crear el artículo', 
          'error'
        );
      }
    }
  };

  const handleUpdateArticle = async () => {
    if (!selectedArticle || !adminUser) return;

    try {
      // Parse tags from comma-separated string
      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);

      const updatedArticle = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        subcategory: formData.subcategory,
        tags: tagsArray,
        readTime: formData.readTime,
        content: formData.content,
        featured: formData.featured,
        status: formData.status,
        difficulty: formData.difficulty,
        updatedAt: serverTimestamp()
      };

      const articleRef = doc(db, 'helpArticles', selectedArticle.id);
      await updateDoc(articleRef, updatedArticle);

      if (addNotification) {
        addNotification(
          'Artículo Actualizado', 
          `El artículo "${formData.title}" ha sido actualizado exitosamente`, 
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
        readTime: 5,
        content: '',
        featured: false,
        status: 'draft',
        difficulty: 'beginner'
      });
      setIsEditing(false);
      setSelectedArticle(null);
    } catch (error) {
      console.error("Error al actualizar el artículo:", error);
      if (addNotification) {
        addNotification(
          'Error', 
          'No se pudo actualizar el artículo', 
          'error'
        );
      }
    }
  };

  const handleDeleteArticle = async (id: string, title: string) => {
    if (!adminUser) return;

    if (!window.confirm(`¿Estás seguro de que quieres eliminar el artículo "${title}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'helpArticles', id));

      if (addNotification) {
        addNotification(
          'Artículo Eliminado', 
          `El artículo "${title}" ha sido eliminado exitosamente`, 
          'success'
        );
      }
    } catch (error) {
      console.error("Error al eliminar el artículo:", error);
      if (addNotification) {
        addNotification(
          'Error', 
          'No se pudo eliminar el artículo', 
          'error'
        );
      }
    }
  };

  const handleEditClick = (article: Article) => {
    setSelectedArticle(article);
    setFormData({
      title: article.title,
      description: article.description,
      category: article.category,
      subcategory: article.subcategory,
      tags: article.tags.join(', '),
      readTime: article.readTime,
      content: article.content,
      featured: article.featured,
      status: article.status,
      difficulty: article.difficulty
    });
    setIsEditing(true);
  };

  // Filter articles based on criteria
  const filteredArticles = articles.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          article.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          article.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = filterCategory === 'all' || article.category === filterCategory;
    const matchesStatus = filterStatus === 'all' || article.status === filterStatus;
    const matchesDifficulty = filterDifficulty === 'all' || article.difficulty === filterDifficulty;

    return matchesSearch && matchesCategory && matchesStatus && matchesDifficulty;
  });

  const getDifficultyColor = (difficulty: string) => {
    return difficulties.find(d => d.value === difficulty)?.color || 'bg-gray-100 text-gray-800';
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
        <h2 className="text-2xl font-bold tracking-tight">Gestión del Centro de Ayuda</h2>
        <p className="text-muted-foreground">
          Crea, edita y gestiona los artículos del centro de ayuda para los usuarios.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar artículos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={() => setIsCreating(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Artículo
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
          <CardDescription>
            Filtra los artículos por categoría, estado o dificultad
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
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filtrar por estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                {statuses.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterDifficulty} onValueChange={setFilterDifficulty}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filtrar por dificultad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las dificultades</SelectItem>
                {difficulties.map((difficulty) => (
                  <SelectItem key={difficulty.value} value={difficulty.value}>
                    {difficulty.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Artículos ({filteredArticles.length})</CardTitle>
          <CardDescription>
            Lista de todos los artículos del centro de ayuda
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredArticles.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">No hay artículos</h3>
              <p className="mt-2 text-muted-foreground">
                {searchTerm ? 'No hay artículos que coincidan con tu búsqueda.' : 'Aún no has creado ningún artículo.'}
              </p>
              <Button 
                className="mt-4" 
                onClick={() => setIsCreating(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Crear Primer Artículo
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Título</TableHead>
                  <TableHead>Categoría</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Dificultad</TableHead>
                  <TableHead>Lectura</TableHead>
                  <TableHead>Vistas</TableHead>
                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredArticles.map((article) => (
                  <TableRow key={article.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <div className="bg-muted rounded-md p-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                          <div>{article.title}</div>
                          <div className="text-sm text-muted-foreground truncate max-w-xs">
                            {article.description}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {getCategoryLabel(article.category)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={statuses.find(s => s.value === article.status)?.color || 'bg-gray-100 text-gray-800'}>
                        {statuses.find(s => s.value === article.status)?.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getDifficultyColor(article.difficulty)}>
                        {difficulties.find(d => d.value === article.difficulty)?.label}
                      </Badge>
                    </TableCell>
                    <TableCell>{article.readTime} min</TableCell>
                    <TableCell>{article.views}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditClick(article)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteArticle(article.id, article.title)}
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

      {/* Modal for creating/editing articles */}
      {(isCreating || isEditing) && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>
                  {isEditing ? 'Editar Artículo' : 'Crear Nuevo Artículo'}
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsCreating(false);
                    setIsEditing(false);
                    setSelectedArticle(null);
                    setFormData({
                      title: '',
                      description: '',
                      category: 'general',
                      subcategory: '',
                      tags: '',
                      readTime: 5,
                      content: '',
                      featured: false,
                      status: 'draft',
                      difficulty: 'beginner'
                    });
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <CardDescription>
                {isEditing 
                  ? 'Actualiza la información del artículo' 
                  : 'Completa la información para crear un nuevo artículo'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium">Título *</label>
                      <Input
                        value={formData.title}
                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                        placeholder="Título del artículo"
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">Descripción *</label>
                      <Textarea
                        value={formData.description}
                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                        placeholder="Breve descripción del artículo"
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
                        <label className="text-sm font-medium">Dificultad *</label>
                        <Select 
                          value={formData.difficulty} 
                          onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') => setFormData({...formData, difficulty: value})}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {difficulties.map((difficulty) => (
                              <SelectItem key={difficulty.value} value={difficulty.value}>
                                {difficulty.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">Tiempo de Lectura (minutos)</label>
                      <Input
                        type="number"
                        value={formData.readTime}
                        onChange={(e) => setFormData({...formData, readTime: parseInt(e.target.value) || 5})}
                        placeholder="Tiempo estimado de lectura"
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">Tags (separados por coma)</label>
                      <Input
                        value={formData.tags}
                        onChange={(e) => setFormData({...formData, tags: e.target.value})}
                        placeholder="ej: facturacion, verifactu, inicio"
                      />
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="featured"
                        checked={formData.featured}
                        onChange={(e) => setFormData({...formData, featured: e.target.checked})}
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                      <label htmlFor="featured" className="text-sm font-medium">
                        Artículo destacado
                      </label>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">Estado *</label>
                      <Select 
                        value={formData.status} 
                        onValueChange={(value: 'draft' | 'published' | 'archived') => setFormData({...formData, status: value})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {statuses.map((status) => (
                            <SelectItem key={status.value} value={status.value}>
                              {status.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium">Contenido *</label>
                      <Textarea
                        value={formData.content}
                        onChange={(e) => setFormData({...formData, content: e.target.value})}
                        placeholder="Contenido del artículo..."
                        rows={12}
                      />
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end gap-2 pt-4">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setIsCreating(false);
                      setIsEditing(false);
                      setSelectedArticle(null);
                      setFormData({
                        title: '',
                        description: '',
                        category: 'general',
                        subcategory: '',
                        tags: '',
                        readTime: 5,
                        content: '',
                        featured: false,
                        status: 'draft',
                        difficulty: 'beginner'
                      });
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button 
                    onClick={isEditing ? handleUpdateArticle : handleCreateArticle}
                  >
                    {isEditing ? 'Actualizar Artículo' : 'Crear Artículo'}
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