import { PageShell } from '@/components/layout/page-shell';
import { Hero } from '@/features/landing/hero';
import { Features } from '@/features/landing/features';
import { SportsShowcase } from '@/features/landing/sports-showcase';
import { HowItWorks } from '@/features/landing/how-it-works';

export default function LandingPage() {
  return (
    <PageShell>
      <Hero />
      <Features />
      <SportsShowcase />
      <HowItWorks />
    </PageShell>
  );
}
