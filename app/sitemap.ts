import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { getArchiveList } from '@/lib/archive';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const past = await getArchiveList();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/archive`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE_URL}/how`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/leaderboard`, lastModified: now, changeFrequency: 'daily', priority: 0.5 },
    ...past.map((q) => ({
      url: `${SITE_URL}/quiz/${q.date}`,
      lastModified: new Date(q.date + 'T15:00:00Z'), // KST 자정 다음날 = 공개 시점
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}
