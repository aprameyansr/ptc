import type { MetadataRoute } from 'next';
import { absolute } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absolute('/'), changeFrequency: 'monthly', priority: 1 },
    { url: absolute('/grade'), changeFrequency: 'monthly', priority: 0.9 },
    { url: absolute('/gpa'), changeFrequency: 'monthly', priority: 0.9 },
    { url: absolute('/license'), changeFrequency: 'yearly', priority: 0.2 },
  ];
}
