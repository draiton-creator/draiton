import { Header } from '@/components/landing/header';
import { Footer } from '@/components/landing/footer';
import { FeaturesHero } from '@/components/landing/features/hero';
import { FeaturesGrid } from '@/components/landing/features/grid';
import { FeaturesShowcase } from '@/components/landing/features/showcase';
import { FeaturesHRSection } from '@/components/landing/features/hr-section';
import { FeaturesAISuite } from '@/components/landing/features/ai-suite';

export default function CaracteristicasPage() {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header />
      <main className="flex-1">
        <FeaturesHero />
        <FeaturesGrid />
        <FeaturesAISuite />
        <FeaturesHRSection />
        <FeaturesShowcase />
      </main>
      <Footer />
    </div>
  );
}
