import { Header } from '@/components/landing/header';
import { Footer } from '@/components/landing/footer';
import { TimeTrackingHero } from '@/components/landing/time-tracking/hero';
import { TimeTrackingFeatures } from '@/components/landing/time-tracking/features';
import { TimeTrackingBenefits } from '@/components/landing/time-tracking/benefits';

export default function ControlHorarioPage() {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header />
      <main className="flex-1">
        <TimeTrackingHero />
        <TimeTrackingFeatures />
        <TimeTrackingBenefits />
      </main>
      <Footer />
    </div>
  );
}
