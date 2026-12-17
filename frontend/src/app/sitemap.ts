import type { MetadataRoute } from 'next';
import { API_URL } from '@/lib/constants';
import { SITE_URL, isPublicPost, validEntry } from '@/lib/seo';
import { teacherBoards } from '@/lib/teacher-boards';

const PAGE_SIZE = 100;
const MAX_PAGES = 100;
const paths = [
  '/', '/about', '/faq', '/announcements', '/posts', '/jobs', '/materials',
  ...teacherBoards.map((category) => `/posts?category=${category}`),
];

type Entry = { id: string; createdAt: string; updatedAt?: string };
type Post = Entry & { category: string; isAnonymous: boolean };
type Notice = Entry & { isPublished: boolean };

async function fetchEntries(path: string) {
  const response = await fetch(`${API_URL}/${path}`, {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const urls: MetadataRoute.Sitemap = paths.map((path) => ({ url: new URL(path, SITE_URL).href }));
  const seen = new Set<string>();
  function add(section: string, item: Entry) {
    if (!validEntry(item)) return;
    const url = `${SITE_URL}/${section}/${item.id}`;
    if (seen.has(url) || urls.length >= 50000) return;
    seen.add(url);
    const modified = item.updatedAt && Number.isFinite(Date.parse(item.updatedAt)) ? item.updatedAt : item.createdAt;
    urls.push({ url, lastModified: new Date(modified) });
  }

  try {
    let totalPages = 1;
    for (let page = 1; page <= Math.min(totalPages, MAX_PAGES); page++) {
      const body = await fetchEntries(`posts?limit=${PAGE_SIZE}&page=${page}&sort=createdAt&order=desc`);
      const posts: Post[] = body.data;
      posts.filter(isPublicPost).forEach((post) => add('posts', post));
      totalPages = Number(body.meta?.totalPages) || 1;
    }
  } catch {
    console.warn('[sitemap] 게시글 조회 중단');
  }

  try {
    const notices: Notice[] = await fetchEntries('announcements');
    notices.filter((item) => item?.isPublished === true).forEach((item) => add('announcements', item));
  } catch {
    console.warn('[sitemap] 공지 조회 실패');
  }
  return urls;
}
