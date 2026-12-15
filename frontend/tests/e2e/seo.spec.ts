import { expect, test } from '@playwright/test';

test('공개 HTML의 대표 주소, 공유 정보와 RSS가 같은 사이트를 가리킨다', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  const site = new URL(robots.match(/^Sitemap: (.+)$/m)![1]!).origin;
  expect(robots).not.toContain('Disallow: /_next/');
  for (const path of ['/', '/posts', '/jobs', '/materials', '/about', '/faq', '/announcements']) {
    const res = await request.get(path, { headers: { 'User-Agent': 'Googlebot' } });
    expect(res.status(), path).toBe(200);
    const html = await res.text();
    const canonical = new URL(html.match(/rel="canonical" href="([^"]+)"/)![1]!);
    expect(canonical.href).toBe(new URL(path, site).href);
    expect(new URL(html.match(/property="og:url" content="([^"]+)"/)![1]!).href).toBe(canonical.href);
    expect(html).toContain('application/rss+xml');
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="robots" content="index, follow');
    expect(html.match(/<h1[ >]/g), path).toHaveLength(1);
  }
});

test('인증·검색·익명 게시판은 HTML에서 색인을 제외한다', async ({ request }) => {
  for (const path of ['/login', '/register', '/reset-password', '/posts?category=ANONYMOUS', '/posts?q=IEP', '/materials?q=IEP']) {
    const html = await (await request.get(path)).text();
    expect(html, path).toContain('name="robots" content="noindex');
  }
});
