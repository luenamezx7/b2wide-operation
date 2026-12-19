'use client';

import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import { config } from '@/config';
import toqueB2wide from '../../../public/media/toque-b2wide.jpg';
import styles from './Sections.module.css';
import { ScrollReveal } from '../ScrollReveal';
import { useLocale } from '@/lib/locale';
import { ScrollFillText } from '../ui/scroll-fill-headline';
import { Button } from '../ui/cnippet-button';

export function CTAFinal() {
  const { t } = useLocale();
  const whatsapp = `https://wa.me/${config.whatsapp.number}?text=${encodeURIComponent(t(config.whatsapp.message))}`;

  return <section id="cta-final" aria-labelledby="cta-title" className={`${styles.section} ${styles.brandCta}`}>
    <span id="manifesto" className={styles.ctaAnchor} aria-hidden="true" />
    <div className={`${styles.container} ${styles.finalCta}`}>
      <div className={styles.ctaLayout}>
           <h2 id="cta-title" data-heading-static data-scroll-fill-heading><ScrollFillText lines={[t('Vamos entender seu próximo passo?')]} /></h2>
      </div>
      <div className={styles.ctaVisual} data-cta-visual>
        <div className={styles.ctaImageMotion}>
          <Image src={toqueB2wide} alt={t('Duas mãos se aproximando com a marca B2WIDE ao centro')} fill sizes="(max-width: 767px) calc(100vw - 48px), (max-width: 1280px) 45vw, 540px" quality={90} className={styles.ctaBrandImage} loading="lazy" />
        </div>
      </div>
        <div className={styles.ctaBottom}><ScrollReveal as="p">{t('Conte o que precisa organizar na sua rotina. Vamos conversar sobre gestão, atendimento e presença digital para o seu negócio.')}</ScrollReveal><ScrollReveal className={styles.ctaActions} delay={.1}>
         <Button size="xl" variant="secondary" render={<a href={whatsapp} target="_blank" rel="noopener noreferrer" />} data-cta-section="cta-final" data-cta-solution="diagnostico">{t('Conversar sobre meu negócio')} <ArrowUpRight size={16} aria-hidden="true" /></Button>
      </ScrollReveal></div>
    </div>
  </section>;
}
