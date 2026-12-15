import type { Metadata } from 'next';

export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    'https://www.teacherlounge.co.kr',
).origin;

export const rssTypes = { 'application/rss+xml': `${SITE_URL}/feed.xml` };
export const shareImage = {
  url: `${SITE_URL}/og-default.png`,
  width: 1200,
  height: 630,
  alt: '교사쉼터',
};

export function publicMetadata(path: string, title: string, description: string): Metadata {
  const url = new URL(path, SITE_URL).href;
  const shareTitle = path === '/' ? title : `${title} | 교사쉼터`;
  return {
    title: path === '/' ? { absolute: title } : title,
    description,
    alternates: { canonical: url, types: rssTypes },
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
    openGraph: {
      type: 'website',
      locale: 'ko_KR',
      siteName: '교사쉼터',
      title: shareTitle,
      description,
      url,
      images: [shareImage],
    },
    twitter: { card: 'summary_large_image', title: shareTitle, description, images: [shareImage.url] },
  };
}

export function isPublicPost(post: { category: string; isAnonymous: boolean }) {
  return post?.isAnonymous === false && !!post.category && post.category !== 'ANONYMOUS';
}

export function validEntry(entry: { id: string; createdAt: string }) {
  return (
    typeof entry?.id === 'string' &&
    /^[a-zA-Z0-9_-]+$/.test(entry.id) &&
    typeof entry.createdAt === 'string' &&
    Number.isFinite(Date.parse(entry.createdAt))
  );
}

export function textPreview(html: string, length = 160) {
  return Array.from(
    html
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  )
    .slice(0, length)
    .join('');
}
