'use client';

import { useState, useEffect, useContext } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Bookmark,
  BookmarkCheck,
  Tag,
  StickyNote,
  Calendar,
  Euro,
  MapPin,
  ExternalLink,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { isGrantSavedByUser, saveGrant, SavedGrant, NewSavedGrant } from '@/lib/firestore/saved-grants';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { AuthContext } from '@/context/auth-context';

interface GrantCardProps {
  title: string;
  summary: string;
  sourceLink: string;
  source?: string;
  deadline?: string;
  amount?: string;
  type?: 'grant' | 'tender' | 'loan' | 'tax_benefit';
  saved?: boolean;
  onSaved?: (grant: SavedGrant) => void;
}

export function GrantCard({
  title,
  summary,
  sourceLink,
  source,
  deadline,
  amount,
  type = 'grant',
  saved: initialSaved = false,
  onSaved
}: GrantCardProps) {
  const { user } = useContext(AuthContext);
  const [isSaved, setIsSaved] = useState(initialSaved);
  const [isSaving, setIsSaving] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [status, setStatus] = useState<SavedGrant['status']>('to_review');
  const [tags, setTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [newTag, setNewTag] = useState('');
  const { toast } = useToast();

  // Verificar si la ayuda ya está guardada cuando se monta el componente
  useEffect(() => {
    const checkSavedStatus = async () => {
      if (!user) return;

      try {
        const saved = await isGrantSavedByUser(user.uid, sourceLink);
        setIsSaved(saved);
      } catch (error) {
        console.error('Error checking saved status:', error);
      }
    };

    if (user) {
      checkSavedStatus();
    }
  }, [sourceLink, user]);

  const handleSave = async () => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Debes iniciar sesión para guardar ayudas.",
      });
      return;
    }

    setIsSaving(true);
    try {
      const newGrant: NewSavedGrant = {
        ownerId: user.uid,
        title,
        summary,
        sourceLink,
        type,
        source: source as any || 'other',
        status: 'to_review',
        tags,
        notes,
        deadline: deadline ? new Date(deadline) : undefined
      };

      const grantId = await saveGrant(newGrant);

      setIsSaved(true);
      toast({
        title: "Ayuda guardada",
        description: "La ayuda ha sido añadida a tu biblioteca.",
      });

      if (onSaved) {
        // onSaved(datos de la ayuda guardada);
      }
    } catch (error) {
      console.error('Error saving grant:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo guardar la ayuda. Inténtalo de nuevo.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const getSourceColor = (src: string = '') => {
    switch(src.toLowerCase()) {
      case 'bdns': return 'bg-blue-100 text-blue-800';
      case 'placsp': return 'bg-green-100 text-green-800';
      case 'ted': return 'bg-purple-100 text-purple-800';
      case 'european_funds': return 'bg-yellow-100 text-yellow-800';
      case 'regional': return 'bg-red-100 text-red-800';
      case 'local': return 'bg-indigo-100 text-indigo-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (grantType: string) => {
    switch(grantType) {
      case 'grant': return 'bg-green-100 text-green-800';
      case 'tender': return 'bg-blue-100 text-blue-800';
      case 'loan': return 'bg-yellow-100 text-yellow-800';
      case 'tax_benefit': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (grantStatus: string) => {
    switch(grantStatus) {
      case 'to_review': return 'bg-gray-100 text-gray-800';
      case 'preparing': return 'bg-yellow-100 text-yellow-800';
      case 'submitted': return 'bg-blue-100 text-blue-800';
      case 'under_evaluation': return 'bg-indigo-100 text-indigo-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card className={`transition-all duration-200 ${isSaved ? 'border-primary border-2' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg line-clamp-2">{title}</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSave}
            disabled={isSaving || isSaved}
            className="h-8 w-8 p-0"
          >
            {isSaved ? (
              <BookmarkCheck className="h-4 w-4 text-primary" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </Button>
        </div>
        <div className="flex flex-wrap gap-2 mt-2">
          {source && (
            <Badge variant="secondary" className={getSourceColor(source)}>
              <MapPin className="h-3 w-3 mr-1" />
              {source.toUpperCase()}
            </Badge>
          )}
          <Badge variant="secondary" className={getTypeColor(type)}>
            {type === 'grant' && 'Subvención'}
            {type === 'tender' && 'Licitación'}
            {type === 'loan' && 'Préstamo'}
            {type === 'tax_benefit' && 'Beneficio Fiscal'}
          </Badge>
          {amount && (
            <Badge variant="secondary" className="bg-emerald-100 text-emerald-800">
              <Euro className="h-3 w-3 mr-1" />
              {amount}
            </Badge>
          )}
          {deadline && deadline.trim() !== '' && !isNaN(Date.parse(deadline)) && (
            <Badge variant="secondary" className="bg-orange-100 text-orange-800">
              <Calendar className="h-3 w-3 mr-1" />
              {new Date(deadline).toLocaleDateString('es-ES')}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-3 line-clamp-3">{summary}</p>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(sourceLink, '_blank')}
            className="flex items-center gap-1"
          >
            <ExternalLink className="h-4 w-4" />
            Ver Fuente
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center gap-1"
          >
            <StickyNote className="h-4 w-4" />
            {showDetails ? 'Ocultar' : 'Detalles'}
          </Button>
        </div>

        {showDetails && (
          <div className="mt-4 space-y-4 p-4 bg-muted rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Etiquetas
                </h4>
                <div className="flex flex-wrap gap-2 mb-2">
                  {tags.map((tag, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="cursor-pointer"
                      onClick={() => handleRemoveTag(tag)}
                    >
                      {tag}
                      <XCircle className="h-3 w-3 ml-1" />
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Añadir etiqueta..."
                    onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                  />
                  <Button size="sm" onClick={handleAddTag}>+</Button>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  Estado
                </h4>
                <Select value={status} onValueChange={(value: SavedGrant['status']) => setStatus(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="to_review">Por revisar</SelectItem>
                    <SelectItem value="preparing">Preparando</SelectItem>
                    <SelectItem value="submitted">Solicitada</SelectItem>
                    <SelectItem value="under_evaluation">En evaluación</SelectItem>
                    <SelectItem value="approved">Aprobada</SelectItem>
                    <SelectItem value="rejected">Rechazada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <StickyNote className="h-4 w-4" />
                Notas
              </h4>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Añade notas personales sobre esta ayuda..."
                rows={3}
              />
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between items-center pt-3">
        <div className="flex items-center gap-2">
          {isSaved && (
            <Badge className={getStatusColor(status)}>
              {status === 'to_review' && 'Por revisar'}
              {status === 'preparing' && 'Preparando'}
              {status === 'submitted' && 'Solicitada'}
              {status === 'under_evaluation' && 'En evaluación'}
              {status === 'approved' && 'Aprobada'}
              {status === 'rejected' && 'Rechazada'}
            </Badge>
          )}
        </div>
        <div className="text-xs text-muted-foreground">
          {deadline && deadline.trim() !== '' && !isNaN(Date.parse(deadline)) && (
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>Plazo: {format(new Date(deadline), 'dd MMM yyyy', { locale: es })}</span>
            </div>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}