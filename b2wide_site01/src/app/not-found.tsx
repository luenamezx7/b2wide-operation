import type { Metadata } from 'next';
import { NotFoundScene } from '@/components/NotFoundScene';

export const metadata: Metadata = { title: 'Página não encontrada | B2WIDE', robots: { index: false, follow: false } };

export default function NotFound() {
  return <NotFoundScene />;
}
