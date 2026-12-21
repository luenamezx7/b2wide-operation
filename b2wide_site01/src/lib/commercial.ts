import { config } from '@/config';

export function commercialHref(message = config.whatsapp.message): string {
  return `https://wa.me/${config.whatsapp.number}?text=${encodeURIComponent(message)}`;
}

