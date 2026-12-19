'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ScrollFillText } from '../ui/scroll-fill-headline';
import { TiltedGridHero } from '../ui/tilted-grid-hero';
import { ScrollReveal } from '../ScrollReveal';
import styles from './MascotSolutions.module.css';
import { useLocale } from '@/lib/locale';

const SUPPORT_CARDS = [
  { id: 'conversation', bg: '#ff168d', ink: '#000000', muted: '#4a0026', kicker: 'Primeira conversa', title: 'Vamos entender seu negócio.', description: 'Converse com a B2WIDE para escolher o que faz sentido para você.' },
  { id: 'human', bg: '#ffffff', ink: '#111111', muted: '#5c5c63', kicker: 'Atendimento', title: 'Gente de verdade do outro lado.', description: 'Você fala com a equipe da B2WIDE pelo WhatsApp, sem fila de robô.' },
  { id: 'guidance', bg: '#000000', ink: '#ffffff', muted: '#b3b3b8', kicker: 'Placas', title: 'Orientação para usar sua placa.', description: 'Conte com a equipe para entender o acesso pelo NFC e QR Code.' },
  { id: 'scope', bg: '#7c3aed', ink: '#ffffff', muted: '#e3d6ff', kicker: 'Clareza', title: 'Tudo combinado antes de começar.', description: 'Escopo, etapas e valores alinhados com você, sem surpresa no caminho.' },
  { id: 'destination', bg: '#b9ef75', ink: '#000000', muted: '#344a1c', kicker: 'Destino da placa', title: 'Mudou o link? Fale com a gente.', description: 'A equipe confere as opções disponíveis para o destino da sua placa.' },
  { id: 'mobile', bg: '#ff7a1a', ink: '#1f0b00', muted: '#4d2300', kicker: 'Celular primeiro', title: 'Pensado para quem chega pelo celular.', description: 'Páginas leves para quem vem do Instagram, do WhatsApp ou da placa.' },
  { id: 'project', bg: '#141414', ink: '#ffffff', muted: '#b3b3b8', kicker: 'Seu projeto', title: 'Dúvidas sobre o seu projeto?', description: 'Converse com a B2WIDE para alinhar os próximos passos.' },
  { id: 'after', bg: '#d7ecff', ink: '#06203a', muted: '#2d4a66', kicker: 'Depois da entrega', title: 'Seguimos juntos depois da entrega.', description: 'Ajustes e próximos passos combinados com você, no seu ritmo.' },
] as const;

const escapeSvg = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function wrap(text: string, limit: number) {
  return text.split(/\s+/).reduce<string[]>((lines, word) => {
    const last = lines.length - 1;
    if (last < 0 || lines[last].length + word.length + 1 > limit) lines.push(word);
    else lines[last] += ` ${word}`;
    return lines;
  }, []);
}

/** The original card (solid colour, large title and description) with a glass sheen: a diagonal light, a soft streak and a bright top rim. */
function supportImage(card: (typeof SUPPORT_CARDS)[number], title: string, description: string) {
  const titleLines = wrap(title, 20);
  const bodyLines = wrap(description, 26);
  const heading = titleLines.map((line, index) => `<tspan x="88" y="${150 + index * 104}">${escapeSvg(line)}</tspan>`).join('');
  const bodyTop = Math.max(460, 150 + titleLines.length * 104 + 60);
  const body = bodyLines.map((line, index) => `<tspan x="88" y="${bodyTop + index * 88}">${escapeSvg(line)}</tspan>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="828" viewBox="0 0 1200 828"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".38" stop-color="#fff" stop-opacity=".06"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient><linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="828" fill="${card.bg}"/><rect width="1200" height="828" fill="url(#g)"/><path d="M-80 828 L520 -40 L700 -40 L100 828 Z" fill="url(#s)" opacity=".7"/><rect x="0" y="0" width="1200" height="5" fill="#fff" opacity=".45"/><g fill="${card.ink}" font-family="Arial, Helvetica, sans-serif"><text font-size="100" font-weight="700" letter-spacing="-3">${heading}</text><text font-size="72" font-weight="400">${body}</text></g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** The same card drawn on a canvas, so it can use the page's own Google Sans
 *  (an SVG inside <img> cannot reach web fonts and falls back to Arial). */
function drawSupportCard(card: (typeof SUPPORT_CARDS)[number], title: string, description: string, family: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200; canvas.height = 828;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = card.bg; ctx.fillRect(0, 0, 1200, 828);
  const sheen = ctx.createLinearGradient(0, 0, 1200, 828);
  sheen.addColorStop(0, 'rgb(255 255 255 / 34%)'); sheen.addColorStop(.38, 'rgb(255 255 255 / 6%)'); sheen.addColorStop(.55, 'rgb(255 255 255 / 0%)'); sheen.addColorStop(1, 'rgb(0 0 0 / 14%)');
  ctx.fillStyle = sheen; ctx.fillRect(0, 0, 1200, 828);
  const streak = ctx.createLinearGradient(-80, 0, 700, 0);
  streak.addColorStop(0, 'rgb(255 255 255 / 0%)'); streak.addColorStop(.5, 'rgb(255 255 255 / 15%)'); streak.addColorStop(1, 'rgb(255 255 255 / 0%)');
  ctx.fillStyle = streak; ctx.beginPath(); ctx.moveTo(-80, 828); ctx.lineTo(520, -40); ctx.lineTo(700, -40); ctx.lineTo(100, 828); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgb(255 255 255 / 45%)'; ctx.fillRect(0, 0, 1200, 5);
  ctx.fillStyle = card.ink; ctx.textBaseline = 'alphabetic';
  // Wrap by measured width (not character count) and shrink until the copy
  // fits the card, so long titles or translations never run off the edge.
  const padX = 88, padTop = 92, padBottom = 72, maxWidth = 1200 - padX * 2;
  const spacing = (value: string) => { if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = value; };
  const lines = (text: string) => text.split(/\s+/).reduce<string[]>((rows, word) => {
    const last = rows.length - 1;
    if (last >= 0 && ctx.measureText(`${rows[last]} ${word}`).width <= maxWidth) rows[last] += ` ${word}`;
    else rows.push(word);
    return rows;
  }, []);
  let titleSize = 100, bodySize = 64, titleRows: string[] = [], bodyRows: string[] = [];
  for (let attempt = 0; attempt < 8; attempt++) {
    ctx.font = `700 ${titleSize}px ${family}`; spacing(`${-titleSize * .03}px`); titleRows = lines(title);
    ctx.font = `400 ${bodySize}px ${family}`; spacing('0px'); bodyRows = lines(description);
    const height = titleRows.length * titleSize * 1.06 + bodySize * .9 + bodyRows.length * bodySize * 1.34;
    if (height <= 828 - padTop - padBottom) break;
    titleSize *= .92; bodySize *= .92;
  }
  ctx.font = `700 ${titleSize}px ${family}`; spacing(`${-titleSize * .03}px`);
  let y = padTop + titleSize * .86;
  titleRows.forEach(row => { ctx.fillText(row, padX, y); y += titleSize * 1.06; });
  ctx.font = `400 ${bodySize}px ${family}`; spacing('0px');
  ctx.globalAlpha = .82;
  // Title holds the top, description sits on the bottom edge: the card reads as one composition.
  y = Math.max(y - titleSize * 1.06 + bodySize * 2, 828 - padBottom - (bodyRows.length - 1) * bodySize * 1.34);
  bodyRows.forEach(row => { ctx.fillText(row, padX, y); y += bodySize * 1.34; });
  ctx.globalAlpha = 1;
  // toBlob encodes off the main thread; a data URL keeps the page's img-src policy.
  return new Promise<string | null>(resolve => canvas.toBlob(blob => {
    if (!blob) return resolve(null);
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  }, 'image/png'));
}

export function MascotSolutions() {
  const { t } = useLocale();
  const [manualStep, setManualStep] = useState(0);
  const [drawn, setDrawn] = useState<Record<string, string>>({});
  const items = useMemo(() => SUPPORT_CARDS.map(card => {
    const title = t(card.title), description = t(card.description);
    return { id: card.id, title, description, src: drawn[`${card.id}:${title}`] ?? supportImage(card, title, description) };
  }), [t, drawn]);

  const sectionRef = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); observer.disconnect(); }
    }, { rootMargin: '150% 0px' });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    const family = getComputedStyle(document.body).getPropertyValue('--font-display').trim() || 'sans-serif';
    const fonts = document.fonts;
    Promise.all([fonts.load(`700 100px ${family}`), fonts.load(`400 72px ${family}`)]).catch(() => undefined).then(async () => {
      const next: Record<string, string> = {};
      for (const card of SUPPORT_CARDS) {
        // Yield between cards so scrolling keeps its frames.
        await new Promise(resolve => setTimeout(resolve, 0));
        if (cancelled) return;
        const title = t(card.title), src = await drawSupportCard(card, title, t(card.description), family);
        if (src) next[`${card.id}:${title}`] = src;
      }
      if (!cancelled) setDrawn(next);
    });
    return () => { cancelled = true; };
  }, [near, t]);

  return <section ref={sectionRef} id="mascot-solutions" aria-labelledby="mascot-solutions-title" className={styles.section}>
    <div className={`${styles.container} ${styles.head}`}>
      <div className={styles.guide} aria-hidden="true"><Image src="/images/avatars/Avatar_making_inviting_gesture_ecaa89cd_2K.png" alt="" width={1084} height={1451} sizes="(max-width: 767px) 120px, 200px" className={styles.guideImage} /></div>
      <div className={styles.headCopy}>
      <h2 id="mascot-solutions-title" data-heading-static data-scroll-fill-heading className={styles.title}><ScrollFillText lines={[t('Suporte para o próximo passo.')]} /></h2>
      <ScrollReveal><p className={styles.intro}>{t('Da escolha da placa às dúvidas sobre o projeto, fale com a equipe da B2WIDE.')}</p></ScrollReveal>
      </div>
    </div>
    <TiltedGridHero
      images={items.map(item => ({ src: item.src, alt: `${item.title} ${item.description}` }))}
      manualStep={manualStep} className={styles.band} tileHeight={65} aspectRatio={1.45} gap={0} facets={1} axis={50} curve={34} fade={12} speed={6}
      role="region" aria-label={t('Suporte da B2WIDE')} aria-roledescription={t('Carrossel')}
    />
    <div className={styles.controls}>
      <button type="button" aria-label={t('Suporte anterior')} onClick={() => setManualStep(value => value - 1)}><ArrowLeft size={18} aria-hidden="true" /></button>
      <button type="button" aria-label={t('Próximo suporte')} onClick={() => setManualStep(value => value + 1)}><ArrowRight size={18} aria-hidden="true" /></button>
    </div>
    {/* The curved band repeats decorative slices; expose each message just once. */}
    <ul className="sr-only">{items.map(item => <li key={item.id}><strong>{item.title}</strong> {item.description}</li>)}</ul>
  </section>;
}

export default MascotSolutions;
