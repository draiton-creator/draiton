
import { Header } from '@/components/landing/header';
import { Footer } from '@/components/landing/footer';

export default function ExtensionesLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-col min-h-screen bg-background text-foreground">
            <Header />
            <main className="flex-1">
                {children}
            </main>
            <Footer />
        </div>
    );
}
