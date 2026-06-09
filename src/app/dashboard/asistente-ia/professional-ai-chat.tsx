'use client';

import { useState, useTransition, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Sparkles, Send, Loader2, Upload, Bot, User, Mic } from 'lucide-react';
import { type MessageData } from 'genkit/model';
import { askBusinessAssistantAction } from './actions';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';

type Message = {
    role: 'user' | 'model';
    text: string;
};

interface AiAssistantChatProps {
    fiscalContext?: {
        income?: number;
        expenses?: number;
        ivaDevengado?: number;
        ivaSoportado?: number;
        netProfit?: number;
        regime?: string;
    };
}

export function ProfessionalAiChat({ fiscalContext }: AiAssistantChatProps = {}) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isPending, startTransition] = useTransition();
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();
    const [documentContent, setDocumentContent] = useState<string | null>(null);
    const [documentName, setDocumentName] = useState<string | null>(null);
    const [isRecording, setIsRecording] = useState(false);

    const scrollToBottom = () => {
        if (scrollAreaRef.current) {
            const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
            if (viewport) {
                viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
            }
        }
    };
    
    useEffect(() => {
        scrollToBottom();
    }, [messages, isPending]);
    
    const recognitionRef = useRef<any>(null);

    useEffect(() => {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;
            recognitionRef.current.lang = 'es-ES';

            recognitionRef.current.onresult = (event: any) => {
                let interimTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        setInput(prev => prev + event.results[i][0].transcript);
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }
            };
        }

        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
        };
    }, []);

    const toggleRecording = () => {
        if (isRecording) {
            recognitionRef.current?.stop();
            setIsRecording(false);
        } else {
            recognitionRef.current?.start();
            setIsRecording(true);
        }
    };


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;

        let userMessageText = input;
        if(documentName) {
            userMessageText = `Archivo adjunto: ${documentName}\n\n${input}`;
        }
        const userMessage: Message = { role: 'user', text: userMessageText };

        setMessages(prev => [...prev, userMessage]);
        
        const history: MessageData[] = messages.map(msg => ({
            role: msg.role,
            content: [{ text: msg.text }]
        }));

        startTransition(async () => {
            const result = await askBusinessAssistantAction(history, input, documentContent, fiscalContext);
            if (result.response) {
                setMessages(prev => [...prev, { role: 'model', text: result.response ?? '' }]);
            } else if (result.error) {
                setMessages(prev => [...prev, { role: 'model', text: `Error: ${result.error}` }]);
            }
        });

        setInput('');
        setDocumentContent(null);
        setDocumentName(null);
    }

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const text = e.target?.result as string;
                setDocumentContent(text);
                setDocumentName(file.name);
                toast({
                    title: "Archivo cargado",
                    description: `"${file.name}" está listo para ser analizado. Escribe tu consulta y envíala.`,
                });
            };
            reader.onerror = () => {
                toast({
                    variant: "destructive",
                    title: "Error al leer el archivo",
                    description: "No se pudo procesar el archivo seleccionado.",
                });
            };
            reader.readAsText(file);
        }
        event.target.value = '';
    };

    const suggestionQueries = [
        "¿Cuáles son los próximos impuestos que debo pagar?",
        "Explícame el Modelo 303 de IVA.",
        "¿Puedo deducirme el gasto de la gasolina?",
        "Genera un plan de negocio para una consultoría de marketing."
    ];

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-gray-50 to-gray-200 dark:from-gray-900 dark:to-gray-800 rounded-xl shadow-2xl">
        <CardHeader className="border-b dark:border-gray-700">
            <CardTitle className="flex items-center gap-3">
                <motion.div
                    animate={{ rotate: [0, 15, -15, 15, -15, 0] }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                >
                    <Bot className="h-8 w-8 text-primary"/>
                </motion.div>
                <span className="text-2xl font-bold text-gray-800 dark:text-white">Asistente Inteligente Draiton</span>
            </CardTitle>
            <p className="text-sm text-gray-500 dark:text-gray-400 ml-11">Tu experto personal en fiscalidad, contabilidad y negocio.</p>
        </CardHeader>
        <CardContent className="flex-1 overflow-hidden p-0">
            <ScrollArea className="h-full" ref={scrollAreaRef}>
                 <div className="p-6 space-y-6">
                    {messages.length === 0 && !isPending && (
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="p-6 bg-white dark:bg-gray-800/50 rounded-xl shadow-md border border-gray-200 dark:border-gray-700"
                        >
                            <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">¿En qué puedo ayudarte hoy?</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {suggestionQueries.map((query, i) => (
                                    <motion.button
                                        key={i}
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={() => setInput(query)}
                                        className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                    >
                                        {query}
                                    </motion.button>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {messages.map((msg, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3 }}
                            className={`flex items-start gap-4 ${msg.role === 'user' ? 'justify-end' : ''}`}
                        >
                            {msg.role === 'model' && (
                                <div className="flex-shrink-0 size-9 bg-primary/10 text-primary flex items-center justify-center rounded-full border-2 border-primary/20">
                                    <Bot className="h-5 w-5"/>
                                </div>
                            )}
                            <div className={`p-4 rounded-2xl max-w-xl whitespace-pre-wrap shadow-sm ${msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-none'}`}>
                                <p className="text-sm">{msg.text}</p>
                            </div>
                             {msg.role === 'user' && (
                                <div className="flex-shrink-0 size-9 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center rounded-full">
                                    <User className="h-5 w-5"/>
                                </div>
                            )}
                        </motion.div>
                    ))}
                    {isPending && (
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-start gap-4"
                        >
                            <div className="flex-shrink-0 size-9 bg-primary/10 text-primary flex items-center justify-center rounded-full border-2 border-primary/20">
                                <Bot className="h-5 w-5"/>
                            </div>
                            <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 flex items-center gap-3 shadow-sm">
                                <Loader2 className="h-5 w-5 animate-spin text-primary"/>
                                <span className="text-sm text-gray-600 dark:text-gray-300">Draiton está pensando...</span>
                            </div>
                        </motion.div>
                    )}
                 </div>
            </ScrollArea>
        </CardContent>
        <CardFooter className="p-4 border-t dark:border-gray-700 bg-white/50 dark:bg-gray-800/50">
             <div className="relative w-full">
                <form onSubmit={handleSubmit} className="flex gap-2 items-center">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileSelect}
                        className="hidden"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
                    />
                     <motion.div whileTap={{ scale: 0.95 }} className="relative w-full">
                        <Input 
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={documentName ? `Preguntar sobre ${documentName}...` : "Escribe tu consulta o sube un documento..."} 
                            className="h-12 pl-4 pr-28 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-primary/50 dark:bg-gray-700 dark:text-white"
                            disabled={isPending}
                        />
                         <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
                            <Button type="button" variant="ghost" size="icon" disabled={isPending} onClick={handleUploadClick} className="text-gray-500 hover:text-primary">
                                <Upload className="h-5 w-5" />
                                <span className="sr-only">Subir documento</span>
                            </Button>
                            <Button type="button" variant="ghost" size="icon" onClick={toggleRecording} className={`text-gray-500 hover:text-primary ${isRecording ? 'text-red-500' : ''}`}>
                                <Mic className="h-5 w-5" />
                                <span className="sr-only">{isRecording ? 'Dejar de grabar' : 'Grabar voz'}</span>
                            </Button>
                        </div>
                    </motion.div>
                    <motion.div whileTap={{ scale: 0.95 }}>
                        <Button type="submit" size="icon" className="h-12 w-12 rounded-full bg-primary hover:bg-primary/90 transition-transform transform active:scale-90" disabled={isPending || !input.trim()}>
                            <Send className="h-5 w-5" />
                            <span className="sr-only">Enviar</span>
                        </Button>
                    </motion.div>
                </form>
                {documentName && (
                    <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
                        <span>Archivo adjunto: <strong>{documentName}</strong></span>
                        <Button variant="link" size="sm" className="p-0 h-auto" onClick={() => { setDocumentContent(null); setDocumentName(null); }}>Quitar</Button>
                    </div>
                )}
             </div>
        </CardFooter>
    </div>
  )
}


