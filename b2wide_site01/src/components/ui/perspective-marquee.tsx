import type { CSSProperties } from 'react';
import styles from './perspective-marquee.module.css';

export interface MarqueeLogo {
  name: string;
  src: string;
}

export interface PerspectiveMarqueeProps {
  logos: MarqueeLogo[];
  /** Width of the visible strip, used to decide how many copies fill it. */
  width: number;
  playing: boolean;
  logoSize?: number;
  /** Travel speed in pixels per second. */
  speed?: number;
}

/**
 * Logos travel on a tilted plane. The motion is one CSS animation on the
 * compositor; the blur towards the edges comes from pre-blurred copies revealed by masks,
 * so nothing is recalculated per frame on the main thread.
 */
export function PerspectiveMarquee({ logos, width, playing, logoSize = 76, speed = 60 }: PerspectiveMarqueeProps) {
  const gap = Math.round(logoSize * .9);
  const cycle = (logoSize + gap) * logos.length;
  const copies = cycle ? Math.ceil(width / cycle) + 2 : 0;
  const style = {
    '--logo-size': `${logoSize}px`,
    '--logo-gap': `${gap}px`,
    '--cycle': `${cycle}px`,
    '--duration': `${cycle / speed}s`,
  } as CSSProperties;

  const track = (main: boolean) => <div className={styles.track} data-marquee-track={main ? '' : undefined}>
    {Array.from({ length: copies }, (_, copy) => <div key={copy} className={styles.group}>
      {logos.map(logo => <span key={logo.name} className={styles.item}>
        {/* Local SVGs keep their aspect ratio inside equal optical boxes. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo.src} alt="" width={logoSize} height={logoSize} draggable={false} />
      </span>)}
    </div>)}
  </div>;

  return <div className={styles.root} style={style} data-perspective-marquee data-playing={playing} aria-hidden="true">
    <div className={`${styles.layer} ${styles.far}`}><div className={styles.tilt}>{track(false)}</div></div>
    <div className={`${styles.layer} ${styles.mid}`}><div className={styles.tilt}>{track(false)}</div></div>
    <div className={`${styles.layer} ${styles.sharp}`}><div className={styles.tilt}>{track(true)}</div></div>
    <div className={styles.fade} />
  </div>;
}
