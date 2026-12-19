'use client';

import { useRef } from 'react';
import { publicSolutions, type Solution } from '@/config/solutions';
import { useLocale } from '@/lib/locale';
import { StackedCards } from '@/components/ui/glass-cards';
import styles from './Ecosystem.module.css';
import { ScrollFillText } from '../ui/scroll-fill-headline';
import { ChapterPreview } from './EcosystemPreviews';
import { ScrollCue } from '../ui/scroll-cue';

const chapterIds = ['site', 'menu', 'nfc', 'portfolio', 'landing', 'widechat', 'suporte'];
const chapters = chapterIds.map(id => publicSolutions.find(solution => solution.id === id)!);

export function Ecosystem() {
  const { t } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const surfaces = ['#111111', '#151515', '#121212', '#161616', '#111111', '#141414', '#121212'];
  const cards = chapters.map((solution: Solution, index) => ({
    id: solution.id, title: t(solution.name), description: t(solution.need),
    color: surfaces[index % surfaces.length], ink: '#f4f2ef', accent: '#9ad8ff',
    badge: solution.availability === 'development' ? t('Em desenvolvimento') : undefined,
    children: <ChapterPreview solution={solution} />,
  }));

  return <section id="ecossistema" aria-labelledby="ecosystem-title" className={styles.section}>
    <div className={styles.container}>
      <div ref={stageRef} className={styles.stage} data-ecosystem-stage>
      <h2 data-heading-static data-scroll-fill-heading id="ecosystem-title"><ScrollFillText lines={[t('Além da gestão.')]} /></h2>
      <p className={styles.lead}>{t('Sites, cardápios e placas para apresentar seu negócio e facilitar o contato.')}</p>
      <StackedCards items={cards} stageRef={stageRef} />
      </div>
      <p className={styles.note}>{t('Você escolhe o que precisa. O escopo é combinado no diagnóstico.')}</p>
      <ScrollCue tone="dark" />
    </div>
  </section>;
}
