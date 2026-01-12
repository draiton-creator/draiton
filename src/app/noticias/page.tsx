import { NewsBlog } from '@/components/landing/news-blog';
import { db } from '@/lib/firebase/config';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// Interfaz para los artículos de noticias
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

async function getNewsArticles() {
  try {
    const q = query(
      collection(db, 'news'),
      orderBy('publishedAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const articles: any[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      articles.push({
        id: doc.id,
        title: data.title,
        excerpt: data.excerpt,
        content: data.content,
        author: data.author,
        publishedAt: data.publishedAt?.toDate ? data.publishedAt.toDate() : new Date(),
        category: data.category,
        readTime: data.readTime || 5,
        tags: data.tags || [],
        featured: data.featured || false
      });
    });
    
    return articles;
  } catch (error) {
    console.error("Error al cargar las noticias:", error);
    // Devolver artículos de ejemplo en caso de error
    return [
      {
        id: '1',
        title: 'Bienvenido a nuestro centro de noticias',
        excerpt: 'Mantente al día con las últimas actualizaciones y consejos sobre gestión empresarial',
        content: 'Contenido de ejemplo para la primera noticia',
        author: 'Equipo Draiton',
        publishedAt: new Date(),
        category: 'General',
        readTime: 3,
        tags: ['actualizaciones', 'inicio'],
        featured: true
      }
    ];
  }
}

export default async function NewsPage() {
  const articles = await getNewsArticles();

  return (
    <div className="min-h-screen bg-background">
      <NewsBlog articles={articles} />
    </div>
  );
}