import { afterEach, expect, it, vi } from 'vitest';
import { GET } from '@/app/feed.xml/route';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';

const post = {
  id: 'public',
  title: '수업 ]]> & 자료',
  content: '<b>설명</b>',
  category: 'FREE',
  createdAt: '2026-02-01',
  updatedAt: '2026-03-01',
  isAnonymous: false,
};
const posts = [
  post,
  { ...post, id: 'hidden', isAnonymous: true },
  { ...post, id: 'board', category: 'ANONYMOUS' },
  { ...post, id: 'bad', createdAt: 'invalid' },
];
afterEach(() => vi.unstubAllGlobals());

it('사이트맵은 수정 시각과 공개 글·공개 공지만 사용하고 다음 페이지를 조회한다', async () => {
  const request = vi.fn(async (input: string) => {
    const url = new URL(input);
    if (url.pathname.endsWith('/announcements'))
      return Response.json([
        { id: 'notice', isPublished: true, createdAt: post.createdAt },
        { id: 'private', isPublished: false, createdAt: post.createdAt },
      ]);
    return Response.json({
      data: url.searchParams.get('page') === '2' ? [{ ...post, id: 'next' }] : posts,
      meta: { totalPages: 2 },
    });
  });
  vi.stubGlobal('fetch', request);
  const rows = await sitemap();
  const urls = rows.map((row) => new URL(row.url).pathname);
  expect(urls.filter((path) => path.startsWith('/posts/'))).toEqual(['/posts/public', '/posts/next']);
  expect(urls.filter((path) => path.startsWith('/announcements/'))).toEqual(['/announcements/notice']);
  expect(rows[urls.indexOf('/posts/public')]?.lastModified).toEqual(new Date(post.updatedAt));
  expect(rows.every((row) => new URL(row.url).origin === new URL(String(robots().sitemap)).origin)).toBe(true);
  expect(
    request.mock.calls.filter(([url]) => url.includes('/posts?')).every(([url]) => url.includes('limit=100')),
  ).toBe(true);
});

it('RSS는 익명·유효하지 않은 글을 빼고 XML 구분자와 제어 문자를 처리한다', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ data: [{ ...post, content: '가\u0000나' }, ...posts.slice(1)] }));
  const xml = await (await GET()).text();
  expect(xml.match(/<item>/g)).toHaveLength(1);
  expect(xml).toContain(']]]]><![CDATA[>');
  expect(xml).toContain('가나');
  expect(xml).not.toContain('Invalid Date');
});

it('RSS 원본 API 장애를 정상적인 빈 응답으로 캐시하지 않는다', async () => {
  vi.stubGlobal('fetch', async () => new Response(null, { status: 503 }));
  const response = await GET();
  expect(response.status).toBe(503);
  expect(response.headers.get('cache-control')).toContain('no-store');
});
