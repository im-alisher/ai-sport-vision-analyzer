import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Hero } from '@/features/landing/hero';
import { Features } from '@/features/landing/features';
import { SportsShowcase } from '@/features/landing/sports-showcase';
import { HowItWorks } from '@/features/landing/how-it-works';

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <Hero />
        <Features />
        <SportsShowcase />
        <HowItWorks />
      </main>
      <Footer />
    </div>
  );
}
