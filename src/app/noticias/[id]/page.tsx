import { notFound } from 'next/navigation';
import { db } from '@/lib/firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, User, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface NewsArticle {
  id: string;
  title: string;
  content: string;
  author: string;
  publishedAt: Date;
  category: string;
  readTime: number; // en minutos
  tags: string[];
  featured?: boolean;
}

async function getNewsArticle(id: string) {
  try {
    const docRef = doc(db, 'news', id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists) {
      return null;
    }

    const data = docSnap.data();
    return {
      id: docSnap.id,
      title: data.title,
      content: data.content,
      author: data.author,
      publishedAt: data.publishedAt?.toDate ? data.publishedAt.toDate() : new Date(),
      category: data.category,
      readTime: data.readTime || 5,
      tags: data.tags || [],
      featured: data.featured || false
    } as NewsArticle;
  } catch (error) {
    console.error("Error al cargar la noticia:", error);
    return null;
  }
}

export default async function NewsArticlePage({ params }: { params: { id: string } }) {
  const article = await getNewsArticle(params.id);

  if (!article) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <Button variant="outline" size="sm" asChild className="mb-6">
            <Link href="/noticias">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Volver a Noticias
            </Link>
          </Button>
          
          <article className="prose prose-lg dark:prose-invert mx-auto">
            <div className="mb-6">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <Badge variant="secondary">{article.category}</Badge>
                {article.featured && <Badge>Destacado</Badge>}
              </div>
              
              <h1 className="text-4xl font-bold mb-4">{article.title}</h1>
              
              <div className="flex flex-wrap items-center gap-4 text-muted-foreground border-b pb-4 mb-6">
                <div className="flex items-center gap-1">
                  <User className="h-4 w-4" />
                  <span>{article.author}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span>{format(article.publishedAt, 'dd MMMM yyyy', { locale: es })}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  <span>{article.readTime} min lectura</span>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-1 mb-6">
                {article.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    #{tag}
                  </Badge>
                ))}
              </div>
            </div>
            
            <div className="prose prose-lg max-w-none">
              <div dangerouslySetInnerHTML={{ __html: article.content.replace(/\n/g, '<br />') }} />
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}