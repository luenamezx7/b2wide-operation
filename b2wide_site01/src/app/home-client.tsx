'use client';

import { usePrefersReducedMotion } from '@/lib/use-prefers-reduced-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Header } from '@/components/Header';
import { Hero } from '@/components/Hero';
import { HeroToolsMarquee } from '@/components/HeroToolsMarquee';
import { Management } from '@/components/sections/Management';
import { Ecosystem } from '@/components/sections/Ecosystem';
import { HeroBrandStrip } from '@/components/HeroBrandStrip';
import { SectionBackground } from '@/components/sections/SectionBackground';
import { ProofStrip } from '@/components/sections/ProofStrip';
import { landingEvidence } from '@/config/landing-evidence';
import { PlateManagement } from '@/components/sections/PlateManagement';
import { HomepageJourneyMotion } from '@/components/sections/HomepageJourneyMotion';
import BrandEntrance from '@/components/BrandEntrance';
import { OffscreenSections } from '@/components/OffscreenSections';
import { useLocale } from '@/lib/locale';
import { BusinessComparison } from '@/components/sections/BusinessComparison';
import { MotionDiagnosticsLoader } from '@/components/MotionDiagnosticsLoader';
import { DiagnosticQuizLauncher } from '@/components/DiagnosticQuizLauncher';
import { HeadingScrollMotion } from '@/components/HeadingScrollMotion';
import { EdgeSpring } from '@/components/EdgeSpring';
import { MiniSites } from '@/components/sections/MiniSites';
import { LandingPageBlur } from '@/components/sections/LandingPageBlur';

const Services = dynamic(() => import('@/components/Services').then(m => m.Services));
const AboutUs = dynamic(() => import('@/components/AboutUs').then(m => m.AboutUs));
const FAQ = dynamic(() => import('@/components/FAQ').then(m => m.FAQ));
const MascotSolutions = dynamic(() => import('@/components/sections/MascotSolutions').then(m => m.MascotSolutions));
const Footer = dynamic(() => import('@/components/Footer').then(m => m.Footer));
const SocialInvite = dynamic(() => import('@/components/sections/SocialInvite').then(m => m.SocialInvite));
const BrandClosing = dynamic(() => import('@/components/sections/BrandClosing').then(m => m.BrandClosing));

// Split bundles without removing the commercial content from the server HTML.
const WideChat = dynamic(() => import('@/components/sections/WideChat').then(m => m.WideChat));
const DeliveryProcess = dynamic(() => import('@/components/sections/DeliveryProcess').then(m => m.DeliveryProcess));
const PlacaNFCSection = dynamic(() => import('@/components/sections/PlacaNFCSection').then(m => m.PlacaNFCSection));
const CTAFinal = dynamic(() => import('@/components/sections/CTAFinal').then(m => m.CTAFinal));

export default function HomeClient({ nonce }: { nonce?: string }) {
  const { t } = useLocale();
  const reduce = usePrefersReducedMotion();
  const [entrance, setEntrance] = useState({ visible: true, key: 0 });
  const [selectedPlateUse, setSelectedPlateUse] = useState<string>();
  const entranceGeneration = useRef(0);
  const heroRef = useRef<HTMLElement>(null);
  const focusRaf = useRef(0);

  const replayPresentation = useCallback(() => {
    cancelAnimationFrame(focusRaf.current);
    entranceGeneration.current += 1;
    delete document.documentElement.dataset.introSeen;
    setEntrance({ visible: true, key: entranceGeneration.current });
  }, []);

  const handleEntranceComplete = useCallback((entered: boolean) => {
    if (entrance.key !== entranceGeneration.current) return;
    // Reduced motion bypasses BrandEntrance's scroll reset. Land before
    // releasing the cover, including browser reload restores.
    // Explicit deep links still belong to the section-navigation controller.
    // With full motion the cover already reset the scroll when it opened and
    // released it as the fade began; the visitor may be scrolling by now.
    if (entered && reduce && (entrance.key > 0 || !location.hash || location.hash === '#hero')) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    setEntrance({ visible: false, key: entrance.key });
    if (!entered) return;
    focusRaf.current = requestAnimationFrame(() => {
      if (entrance.key === 0 && location.hash && location.hash !== '#hero') {
        // The intro also runs on deep links; restore their destination after it closes.
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      } else {
        heroRef.current?.focus({ preventScroll: true });
      }
    });
  }, [entrance.key, reduce]);

  useEffect(() => () => cancelAnimationFrame(focusRaf.current), []);

  return (
    <>
      {/* The landing owns its edges: the top has its own spring, the bottom ends still.
          Native elastic overscroll is off from the first paint. Rendered by this page
          instead of an html:has() rule, which made the browser re-check the whole
          document on every DOM change. */}
      <style>{'html, body { overscroll-behavior-y: none; }'}</style>
      <LandingPageBlur /><main data-motion-detail={reduce ? 'reduced' : 'full'} className="landing-page w-full max-w-full overflow-x-clip bg-canvas text-ink">
      <HomepageJourneyMotion />
      <HeadingScrollMotion />
      <EdgeSpring />
      <OffscreenSections />
      <MotionDiagnosticsLoader />
      <DiagnosticQuizLauncher />
      {entrance.visible && <BrandEntrance nonce={nonce} key={entrance.key} onComplete={handleEntranceComplete} />}
      <div>
         <a href="#main-content" className="skip-link">{t('Pular para o conteúdo')}</a>
        <Header />
        {/* The edge spring stretches this stage; the header stays outside it. */}
        <div className="relative" data-edge-stage>
          <div id="main-content" tabIndex={-1} className="relative">
               <Hero ref={heroRef} />
               <HeroToolsMarquee />
               <Management />
               <Ecosystem />
               <SectionBackground index={1} experience="solutions">
                  <Services selectedUse={selectedPlateUse} />
               </SectionBackground>
               <MiniSites />
               <div className="chapter-surface-frame">
               <SectionBackground index={0} scene="product" experience="nfc">
                  <HeroBrandStrip />
                  <PlacaNFCSection onSelectUse={setSelectedPlateUse} />
                  <PlateManagement />
               </SectionBackground>
               </div>
               <div className="chapter-surface-frame comparison-frame"><BusinessComparison /></div>

             <div className="chapter-surface-frame">
             <SectionBackground index={4} scene="waves" experience="process">
               <DeliveryProcess />
             </SectionBackground>
             </div>
             <SectionBackground index={3} experience="widechat"><WideChat /></SectionBackground>
             <SectionBackground index={5} experience="applications">
               <MascotSolutions />
             </SectionBackground>
             {landingEvidence.proof.length > 0 && <ProofStrip />}
             <div className="about-surface-frame">
               <SectionBackground index={7} experience="about">
                 <AboutUs />
               </SectionBackground>
             </div>
               <SectionBackground index={8} experience="contact">
                <FAQ />
                 <CTAFinal />
             </SectionBackground>
             <SocialInvite />
          </div>
           <div className="footer-transition"><Footer onViewPresentation={replayPresentation} /></div>
          <BrandClosing />
        </div>
      </div>
    </main></>
  );
}
