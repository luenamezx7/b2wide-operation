import { Google_Sans, Instrument_Serif, Rock_Salt, Sora } from 'next/font/google';

export const googleSans = Google_Sans({ subsets: ['latin'], weight: 'variable', style: ['normal', 'italic'], variable: '--font-google-sans', display: 'swap', adjustFontFallback: false });

/** Titles. */
export const sora = Sora({ subsets: ['latin'], weight: 'variable', variable: '--font-sora', display: 'swap' });

/** Loose marker handwriting for the hero word only. */
export const rockSalt = Rock_Salt({ subsets: ['latin'], weight: '400', display: 'swap' });

export const instrumentSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic', variable: '--font-instrument-serif', display: 'swap' });
