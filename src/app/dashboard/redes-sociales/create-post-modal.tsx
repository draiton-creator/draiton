'use client';

import { useState, useRef, Fragment } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Sparkles, ImagePlus, Facebook, Instagram, Linkedin, Send, XCircle, RefreshCw, Wand2, Bot } from 'lucide-react';
import { generateSocialPost } from '@/ai/flows/generate-social-post';
import { generateImageForPost } from '@/ai/flows/generate-image-for-post';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { AuthContext } from '@/context/auth-context';
import { useContext } from 'react';

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: {
    content?: string;
    hashtags?: string[];
    callToAction?: string;
    imageUrl?: string | null;
  };
}

export function CreatePostModal({ isOpen, onClose, initialData }: CreatePostModalProps) {
  const { toast } = useToast();
  const { user } = useContext(AuthContext);
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingText, setIsGeneratingText] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state - usar datos iniciales si están disponibles
  const [text, setText] = useState(initialData?.content || '');
  const [hashtags, setHashtags] = useState<string[]>(initialData?.hashtags || []);
  const [callToAction, setCallToAction] = useState(initialData?.callToAction || '');
  const [image, setImage] = useState<string | null>(initialData?.imageUrl || null);
  const [platforms, setPlatforms] = useState({ facebook: false, instagram: true, linkedin: false });
  
  // AI assistant state
  const [aiTargetAudience, setAiTargetAudience] = useState('');
  const [aiPlatform, setAiPlatform] = useState('Instagram');
  const [aiCampaignObjective, setAiCampaignObjective] = useState('');
  const [aiKeyInformation, setAiKeyInformation] = useState('');
  const [aiTone, setAiTone] = useState('Profesional');
  const [aiImageStyle, setAiImageStyle] = useState('Fotorealista');
  const [aiAspectRatio, setAiAspectRatio] = useState('1:1');


  const handlePlatformChange = (platform: keyof typeof platforms) => {
    setPlatforms(prev => ({ ...prev, [platform]: !prev[platform] }));
  };

  const handleGenerateContent = async (regenerateImageOnly = false) => {
    if (!regenerateImageOnly) {
      if (!aiTargetAudience || !aiPlatform || !aiCampaignObjective || !aiKeyInformation || !aiTone) {
          toast({ variant: 'destructive', title: 'Campos requeridos', description: 'Por favor, completa todos los campos para generar el texto.' });
          return;
      }
      setIsGeneratingText(true);
      setHashtags([]);
      setCallToAction('');
    }
    
    setIsGeneratingImage(true);

    try {
      let currentText = text;
      if (!regenerateImageOnly) {
        const textResult = await generateSocialPost({
            targetAudience: aiTargetAudience,
            platform: aiPlatform as any,
            campaignObjective: aiCampaignObjective,
            keyInformation: aiKeyInformation,
            tone: aiTone
        });
        currentText = textResult.postContent;
        setText(currentText);
        setHashtags(textResult.hashtags || []);
        setCallToAction(textResult.callToAction || '');
        toast({ title: 'Contenido Generado', description: 'La IA ha creado una propuesta completa.' });
      }

      if (currentText) {
        const imageResult = await generateImageForPost({ 
          postContent: currentText,
          stylePreferences: aiImageStyle,
          aspectRatio: aiAspectRatio as any,
        });
        setImage(imageResult.imageUrl);
        toast({ title: 'Imagen Generada', description: 'La IA ha creado una imagen para tu publicación.' });
      }

    } catch (e) {
        console.error(e);
        const errorMessage = e instanceof Error ? e.message : 'No se pudo generar el contenido.';
        toast({ variant: 'destructive', title: 'Error de IA', description: errorMessage });
    } finally {
        setIsGeneratingText(false);
        setIsGeneratingImage(false);
    }
  }

  const handleSchedulePost = async () => {
    if (!text.trim()) {
      toast({
        variant: 'destructive',
        title: 'Contenido vacío',
        description: 'Por favor, introduce el texto de la publicación.',
      });
      return;
    }

    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Usuario no autenticado',
        description: 'Por favor, inicia sesión para programar una publicación.',
      });
      return;
    }

    setIsLoading(true);

    try {
      // Crear el objeto de publicación programada
      const scheduledPost = {
        ownerId: user.uid,
        content: text,
        hashtags: hashtags,
        callToAction: callToAction,
        imageUrl: image || null,
        platforms: {
          facebook: platforms.facebook,
          instagram: platforms.instagram,
          linkedin: platforms.linkedin
        },
        status: 'scheduled', // Estado inicial
        scheduledAt: serverTimestamp(), // Fecha de programación
        createdAt: serverTimestamp(),
      };

      // Guardar en Firebase
      await addDoc(collection(db, 'scheduledPosts'), scheduledPost);

      toast({
        title: 'Publicación Programada',
        description: 'La publicación ha sido programada correctamente.',
      });

      // Limpiar el formulario
      setText('');
      setHashtags([]);
      setCallToAction('');
      setImage(null);
      setPlatforms({ facebook: false, instagram: false, linkedin: false });

      // Cerrar el modal
      onClose();
    } catch (error) {
      console.error('Error al programar la publicación:', error);
      toast({
        variant: 'destructive',
        title: 'Error al programar',
        description: 'No se pudo programar la publicación. Inténtalo de nuevo.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-3xl max-h-[95vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="text-2xl font-bold flex items-center gap-2"><Wand2 className="h-6 w-6 text-primary"/> Creador de Contenido IA</DialogTitle>
          <DialogDescription>
            Define los parámetros y deja que la IA genere una publicación completa con texto, hashtags e imagen.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 space-y-6">
            {/* AI INPUT SECTION */}
            <div className="p-5 border rounded-xl bg-slate-900/50">
              <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
                <Bot className="h-5 w-5" />
                1. Define los parámetros para la IA
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="ai-target-audience">Público Objetivo</Label>
                  <Input id="ai-target-audience" value={aiTargetAudience} onChange={e => setAiTargetAudience(e.target.value)} placeholder="Ej: Emprendedores digitales" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ai-campaign-objective">Objetivo de la Campaña</Label>
                  <Input id="ai-campaign-objective" value={aiCampaignObjective} onChange={e => setAiCampaignObjective(e.target.value)} placeholder="Ej: Promocionar nuevo servicio" />
                </div>
              </div>
              <div className="space-y-2 mt-4">
                <Label htmlFor="ai-key-information">Información Clave a Incluir</Label>
                <Textarea id="ai-key-information" value={aiKeyInformation} onChange={e => setAiKeyInformation(e.target.value)} placeholder="Ej: Nuevo curso de marketing, 50% de descuento..." rows={2} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="ai-platform">Plataforma</Label>
                  <Select value={aiPlatform} onValueChange={setAiPlatform}><SelectTrigger id="ai-platform"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="Instagram">Instagram</SelectItem><SelectItem value="Facebook">Facebook</SelectItem><SelectItem value="LinkedIn">LinkedIn</SelectItem><SelectItem value="Twitter">Twitter</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ai-tone">Tono</Label>
                  <Select value={aiTone} onValueChange={setAiTone}><SelectTrigger id="ai-tone"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="Profesional">Profesional</SelectItem><SelectItem value="Divertido">Divertido</SelectItem><SelectItem value="Informativo">Informativo</SelectItem><SelectItem value="Cercano">Cercano</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ai-image-style">Estilo Imagen</Label>
                  <Select value={aiImageStyle} onValueChange={setAiImageStyle}><SelectTrigger id="ai-image-style"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="Fotorealista">Fotorealista</SelectItem><SelectItem value="Minimalista">Minimalista</SelectItem><SelectItem value="Vintage">Vintage</SelectItem><SelectItem value="Futurista">Futurista</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ai-aspect-ratio">Aspecto</Label>
                  <Select value={aiAspectRatio} onValueChange={setAiAspectRatio}><SelectTrigger id="ai-aspect-ratio"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="1:1">Cuadrado</SelectItem><SelectItem value="16:9">Horizontal</SelectItem><SelectItem value="9:16">Vertical</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            
            <div className="w-full flex justify-center">
              <Button size="lg" onClick={() => handleGenerateContent(false)} disabled={isGeneratingText || isGeneratingImage}>
                <Sparkles className="mr-2 h-5 w-5" />
                {isGeneratingText ? 'Generando Contenido...' : 'Generar Publicación Completa'}
              </Button>
            </div>

            {/* AI OUTPUT SECTION */}
            <div className="space-y-6">
                <Separator />
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  2. Revisa el contenido generado
                </h3>

                {/* Text Area */}
                <div className="space-y-2 relative">
                  <Label htmlFor="post-text">Texto de la Publicación</Label>
                  {isGeneratingText && <div className="absolute inset-0 bg-background/80 flex items-center justify-center rounded-md z-10"><Loader2 className="h-8 w-8 animate-spin" /><p className="ml-2">Generando texto...</p></div>}
                  <Textarea id="post-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="El texto generado por la IA aparecerá aquí." rows={10} />
                </div>
                
                {/* Hashtags & CTA */}
                {(hashtags.length > 0 || callToAction) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {hashtags.length > 0 && <div className="p-3 border rounded-lg space-y-2 text-sm"><Label>Hashtags Sugeridos</Label><p className="text-muted-foreground">{hashtags.join(' ')}</p></div>}
                    {callToAction && <div className="p-3 border rounded-lg space-y-2 text-sm"><Label>Llamada a la Acción</Label><p className="text-muted-foreground">{callToAction}</p></div>}
                  </div>
                )}
                
                {/* Image Area */}
                <div className="space-y-2">
                  <Label>Imagen de la Publicación</Label>
                  <div className="relative w-full aspect-square rounded-lg border-dashed border flex items-center justify-center bg-background">
                    {isGeneratingImage && <div className="absolute inset-0 bg-background/80 flex items-center justify-center rounded-lg z-10"><Loader2 className="h-8 w-8 animate-spin" /><p className="ml-2">Generando imagen...</p></div>}
                    {image ? (
                      <Fragment>
                        <Image src={image} alt="Imagen generada por IA" fill className="object-contain rounded-lg" />
                        <div className="absolute top-2 right-2 z-20 flex gap-2">
                          <Button variant="secondary" size="icon" title="Regenerar solo la imagen" onClick={() => handleGenerateContent(true)}><RefreshCw className="h-4 w-4" /></Button>
                          <Button variant="destructive" size="icon" title="Eliminar imagen" onClick={() => setImage(null)}><XCircle className="h-4 w-4" /></Button>
                        </div>
                      </Fragment>
                    ) : (
                      !isGeneratingImage && <p className="text-muted-foreground">La imagen generada aparecerá aquí</p>
                    )}
                  </div>
                </div>
            </div>

            {/* PLATFORMS */}
            <div className="p-5 border rounded-xl bg-slate-900/50 space-y-4">
               <h3 className="font-semibold text-lg flex items-center gap-2">3. Elige dónde publicar</h3>
               <div className="flex items-center justify-around">
                  <div className="flex items-center space-x-2"><Checkbox id="p-fb" checked={platforms.facebook} onCheckedChange={()=>handlePlatformChange('facebook')} /><Label htmlFor="p-fb" className="flex items-center gap-2"><Facebook className="h-5 w-5 text-blue-600"/> Facebook</Label></div>
                  <div className="flex items-center space-x-2"><Checkbox id="p-ig" checked={platforms.instagram} onCheckedChange={()=>handlePlatformChange('instagram')} /><Label htmlFor="p-ig" className="flex items-center gap-2"><Instagram className="h-5 w-5 text-pink-500"/> Instagram</Label></div>
                  <div className="flex items-center space-x-2"><Checkbox id="p-li" checked={platforms.linkedin} onCheckedChange={()=>handlePlatformChange('linkedin')} /><Label htmlFor="p-li" className="flex items-center gap-2"><Linkedin className="h-5 w-5 text-blue-800"/> LinkedIn</Label></div>
               </div>
            </div>
        </div>

        <DialogFooter className="p-6 pt-4 bg-background border-t">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancelar</Button>
          <Button onClick={handleSchedulePost} disabled={isLoading || !text}>
             {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Programar Publicación
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

