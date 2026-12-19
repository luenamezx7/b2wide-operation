import type { Metadata } from 'next';
import { config } from '@/config';

export const SITE_URL = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://b2wide.com.br').origin;

export function siteUrl(path = '/'): string {
  return new URL(path, `${SITE_URL}/`).toString();
}

export function pageMetadata(path: string, title: string, description: string): Metadata {
  const socialTitle = path === '/'
    ? title
    : `${title} | ${config.brand.name}`;
  return {
    title: { absolute: socialTitle },
    description,
    alternates: { canonical: siteUrl(path) },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: config.brand.fullName,
      url: siteUrl(path),
      title: socialTitle,
      description,
      images: [{ url: siteUrl(config.meta.ogImage), width: 1200, height: 630, alt: 'B2WIDE — Gestão, atendimento e presença digital' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [siteUrl(config.meta.ogImage)],
    },
  };
}

export const organizationData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': siteUrl('/#organization'),
      name: config.brand.fullName,
      alternateName: [config.brand.name, ...config.brand.alternateNames],
      description: config.meta.description,
      url: siteUrl(),
      logo: siteUrl('/favicon.png'),
      email: 'suporte@b2wide.com.br',
      telephone: `+${config.whatsapp.number}`,
      taxID: '69.194.842/0001-28',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Rua Joaquim Anicacio Pinto, 0 — Residencial Prefeito Ely Rocha',
        addressLocality: 'Piracanjuba',
        addressRegion: 'GO',
        postalCode: '75643-242',
        addressCountry: 'BR',
      },
      sameAs: ['https://www.instagram.com/b2wide/'],
    },
    {
      '@type': 'WebSite',
      '@id': siteUrl('/#website'),
      name: config.brand.fullName,
      alternateName: [config.brand.name, ...config.brand.alternateNames],
      url: siteUrl(),
      inLanguage: 'pt-BR',
      publisher: { '@id': siteUrl('/#organization') },
    },
  ],
};
