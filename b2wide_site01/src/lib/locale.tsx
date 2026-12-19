'use client';

import { refreshEn, refreshEs } from './translations-refresh';
import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { commerceEn, commerceEs } from './translations-commerce';
import { en } from './translations-en';
import { es } from './translations-es';

export type Locale = 'pt' | 'en' | 'es';
type Translation = (text: string) => string;
const LocaleContext = createContext<{ locale: Locale; setLocale: (locale: Locale) => void; t: Translation }>({
  locale: 'pt', setLocale: () => {}, t: text => text,
});
const STORAGE_KEY = 'b2wide-language';
const CHANGE_EVENT = 'b2wide-language-change';
export const publicTranslationPaths = new Set(['/']);
const storedLocale = (): Locale => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'en' || value === 'es' ? value : 'pt';
  }
  catch { return 'pt'; }
};
const serverLocale = (): Locale => 'pt';
const subscribe = (notify: () => void) => {
  const onStorage = (event: StorageEvent) => { if (event.key === STORAGE_KEY || event.key === null) notify(); };
  window.addEventListener('storage', onStorage);
  window.addEventListener(CHANGE_EVENT, notify);
  return () => { window.removeEventListener('storage', onStorage); window.removeEventListener(CHANGE_EVENT, notify); };
};

export function LocaleProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const locale = useSyncExternalStore(subscribe, storedLocale, serverLocale);
  const activeLocale = publicTranslationPaths.has(pathname) ? locale : 'pt';
  useEffect(() => {
    const lang = activeLocale === 'pt' ? 'pt-BR' : activeLocale;
    // Writing the same value still restyles every element that :lang() could match.
    if (document.documentElement.lang !== lang) document.documentElement.lang = lang;
  }, [activeLocale]);
  const changeLocale = (value: Locale) => {
    try { localStorage.setItem(STORAGE_KEY, value); } catch { /* Storage can be disabled. */ }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };
  const t: Translation = text => activeLocale === 'en' ? commerceEn[text] ?? en[text] ?? refreshEn[text] ?? text : activeLocale === 'es' ? commerceEs[text] ?? es[text] ?? refreshEs[text] ?? text : text;
  return <LocaleContext.Provider value={{ locale: activeLocale, setLocale: changeLocale, t }}>{children}</LocaleContext.Provider>;
}

export function useLocale() { return useContext(LocaleContext); }
