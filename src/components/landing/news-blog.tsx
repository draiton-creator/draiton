'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Calendar, Clock, User, MessageSquare, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface NewsArticle {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  publishedAt: Date;
  category: string;
  readTime: number; // en minutos
  tags: string[];
  featured?: boolean;
}

interface NewsBlogProps {
  articles: NewsArticle[];
}

export function NewsBlog({ articles }: NewsBlogProps) {
  return (
    <div className="container mx-auto py-12 px-4">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tight mb-4">Noticias y Actualizaciones</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Mantente al día con las últimas noticias, actualizaciones y consejos sobre gestión empresarial
        </p>
      </div>

      {articles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {articles.map((article) => (
            <NewsCard key={article.id} article={article} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <h3 className="text-xl font-medium mb-2">No hay noticias disponibles</h3>
          <p className="text-muted-foreground">Pronto publicaremos nuevas noticias y actualizaciones.</p>
        </div>
      )}
    </div>
  );
}

interface NewsCardProps {
  article: NewsArticle;
}

function NewsCard({ article }: NewsCardProps) {
  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <div className="p-6">
        <div className="flex flex-wrap gap-2 mb-3">
          <Badge variant="secondary">{article.category}</Badge>
          {article.featured && <Badge variant="default">Destacado</Badge>}
        </div>
        <CardHeader className="p-0 mb-3">
          <CardTitle className="text-xl">{article.title}</CardTitle>
          <CardDescription className="line-clamp-2">{article.excerpt}</CardDescription>
        </CardHeader>
        <div className="flex items-center text-sm text-muted-foreground mb-4">
          <div className="flex items-center gap-1 mr-4">
            <User className="h-4 w-4" />
            <span>{article.author}</span>
          </div>
          <div className="flex items-center gap-1 mr-4">
            <Calendar className="h-4 w-4" />
            <span>{format(article.publishedAt, 'dd MMM yyyy', { locale: es })}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>{article.readTime} min lectura</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 mb-4">
          {article.tags.map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs">
              #{tag}
            </Badge>
          ))}
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/noticias/${article.id}`}>
            Leer más
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </Card>
  );
}

// Exportar componentes
export { NewsBlog, NewsCard };