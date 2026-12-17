import { expect, test } from '@playwright/test';

test('기본 파비콘 주소는 리디렉션 없이 ICO 파일을 반환한다', async ({ request }) => {
  const response = await request.get('/favicon.ico', { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toMatch(/^image\/(x-icon|vnd\.microsoft\.icon)/);
  const icon = await response.body();
  expect([...icon.subarray(0, 6)]).toEqual([0, 0, 1, 0, 1, 0]);
  expect(icon.readUInt32LE(18) + icon.readUInt32LE(14)).toBe(icon.length);
});

test('사이트맵에는 공개 교사별 게시판의 대표 주소만 쿼리로 포함한다', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const boards = [...xml.matchAll(/<loc>([^<]+\?[^<]+)<\/loc>/g)].map((match) => match[1]!);
  const robots = await (await request.get('/robots.txt')).text();
  const site = new URL(robots.match(/^Sitemap: (.+)$/m)![1]!).origin;
  expect(boards.sort()).toEqual([
    `${site}/posts?category=TEACHER_DAYCARE`,
    `${site}/posts?category=TEACHER_KINDERGARTEN`,
    `${site}/posts?category=TEACHER_SPECIAL`,
  ]);
  for (const url of boards) {
    const response = await request.get('/posts' + new URL(url).search, { headers: { 'User-Agent': 'Googlebot' } });
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain(`rel="canonical" href="${url}"`);
    expect(html).toContain(`property="og:url" content="${url}"`);
    expect(html).toContain('name="robots" content="index, follow');
  }
});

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

test('교사별 첫 화면의 HTML에 직군별 예시와 질문 링크가 있다', async ({ request }) => {
  for (const [category, example, jobs] of [
    ['TEACHER_DAYCARE', '어린이집 알림장 예시', 'DAYCARE'],
    ['TEACHER_SPECIAL', '개별화교육계획(IEP) 목표 예시', 'SPECIAL_ED'],
    ['TEACHER_KINDERGARTEN', '놀이 관찰 기록 예시', 'KINDERGARTEN'],
  ]) {
    const path = `/posts?category=${category}`;
    const html = await (await request.get(path, { headers: { 'User-Agent': 'Googlebot' } })).text();
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toContain(example);
    expect(html).toContain(`href="/jobs?jobSubCategory=${jobs}"`);
    expect(html).toContain(`href="/posts/new?category=${category}"`);
    for (const suffix of ['&q=test', '&page=2']) {
      const other = await (await request.get(path + suffix)).text();
      expect(other).not.toContain('aria-label="교사별 길잡이"');
    }
  }
});
