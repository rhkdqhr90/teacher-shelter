import { NextResponse } from 'next/server';
import { API_URL } from '@/lib/constants';
import { SITE_URL, isPublicPost, validEntry, textPreview } from '@/lib/seo';

function xmlText(value: string) {
  return value.replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '');
}

// XML 특수문자 이스케이프 (일반 텍스트 노드용)
function escapeXml(str: string): string {
  return xmlText(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// CDATA 섹션 내부에서 ]]> 가 있으면 CDATA가 조기 종료되어 XML 구조가 파괴됨
// ]]> → ]]]]><![CDATA[> 로 분리하여 안전하게 처리
function safeCdata(str: string): string {
  return xmlText(str).replace(/\]\]>/g, ']]]]><![CDATA[>');
}

export async function GET() {
  let posts: Array<{
    id: string;
    title: string;
    content: string;
    category: string;
    isAnonymous: boolean;
    createdAt: string;
    author: { nickname: string } | null;
  }> = [];

  try {
    // 파라미터명: sort (not sortBy), order (not sortOrder) — NestJS PaginationDto 기준
    // forbidNonWhitelisted: true 설정으로 잘못된 파라미터명은 400 반환됨
    const res = await fetch(`${API_URL}/posts?limit=50&page=1&sort=createdAt&order=desc`, {
      next: { revalidate: 3600 }, // 1시간 캐시
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error('posts API');
    const data = await res.json();
    if (!Array.isArray(data?.data)) throw new Error('posts response');
    posts = data.data;
  } catch {
    return new NextResponse(null, { status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '300' } });
  }

  const rssItems = posts
    .filter((post) => isPublicPost(post) && validEntry(post) && post.title && typeof post.content === 'string')
    .map((post) => {
      const plainContent = textPreview(post.content, 300);
      const authorName = post.author?.nickname || '교사';

      // CDATA 내부의 ]]> 는 XML 파서가 CDATA 종료로 인식 → safeCdata로 분리 처리
      return `
    <item>
      <title><![CDATA[${safeCdata(post.title)}]]></title>
      <link>${SITE_URL}/posts/${post.id}</link>
      <guid isPermaLink="true">${SITE_URL}/posts/${post.id}</guid>
      <pubDate>${new Date(post.createdAt).toUTCString()}</pubDate>
      <description><![CDATA[${safeCdata(plainContent)}]]></description>
      <dc:creator>${escapeXml(authorName)}</dc:creator>
      <category>${escapeXml(post.category)}</category>
    </item>`;
    })
    .join('');

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>교사쉼터</title>
    <link>${SITE_URL}</link>
    <description>특수교사, 보육교사, 유치원교사를 위한 커뮤니티. 교사쉼터의 최신 게시글</description>
    <language>ko</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
    <image>
      <url>${SITE_URL}/og-default.png</url>
      <title>교사쉼터</title>
      <link>${SITE_URL}</link>
    </image>
    ${rssItems}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
