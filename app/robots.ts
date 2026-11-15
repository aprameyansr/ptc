import type { MetadataRoute } from 'next';
import { absolute } from '@/lib/site';

/** Production is open to search engines; preview deployments are kept out of results. */
export default function robots(): MetadataRoute.Robots {
  const production = process.env.VERCEL_ENV === 'production' || !process.env.VERCEL_ENV;
  return production
    ? { rules: { userAgent: '*', allow: '/' }, sitemap: absolute('/sitemap.xml') }
    : { rules: { userAgent: '*', disallow: '/' } };
}
