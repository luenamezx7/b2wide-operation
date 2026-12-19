import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const dynamic = 'force-static';

/** Stable URL for the brand mark (header-less uses, crawlers, old links): the dark b2wide lettering. */
export async function GET() {
  const svg = await readFile(join(process.cwd(), 'public', 'b2wide-header-clara.svg'), 'utf8');
  return new Response(svg, {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' },
  });
}
