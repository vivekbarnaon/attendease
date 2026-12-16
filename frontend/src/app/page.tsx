import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { BannerMarquee } from "@/components/home/BannerMarquee";
import { FeaturesSection } from "@/components/home/FeaturesSection";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { RolesSection } from "@/components/home/RolesSection";
import { BenefitsSection } from "@/components/home/BenefitsSection";
import { CTASection } from "@/components/home/CTASection";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-editorial-warm text-foreground">
      <main className="flex-1">
        <HeroSection />
        <BannerMarquee />
        <FeaturesSection />
        <HowItWorksSection />
        <RolesSection />
        <BenefitsSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
