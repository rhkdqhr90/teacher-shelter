import { expect, test } from '@playwright/test';

// 실제 계정이나 실행 중인 API 없이 비회원 동선을 검증한다.
test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/api/auth/refresh') {
      return route.fulfill({ status: 401, json: { message: '로그인이 필요합니다.' } });
    }
    if (pathname === '/api/posts') {
      return route.fulfill({ json: { data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } } });
    }
    return route.fulfill({ json: [] });
  });
});

test('홈에 교사쉼터 소개가 보인다', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/교사쉼터/);
  const intro = page.getByRole('region', { name: '사이트 소개' });
  await expect(intro.getByRole('heading', { level: 1, name: /교사쉼터/ })).toBeVisible();
});

test('비회원도 자료를 검색하고 유형을 필터링할 수 있다', async ({ page }) => {
  await page.goto('/materials');
  await expect(page.getByText('아직 등록된 자료가 없어요.')).toBeVisible();
  await expect(page.getByRole('link', { name: '자료 올리기' })).toHaveCount(0);
  await page.getByRole('button', { name: 'IEP·개별화교육 서식' }).click();
  await expect(page).toHaveURL(/\/materials\?type=IEP$/);
  const search = page.getByRole('searchbox', { name: '자료 검색' });
  await search.fill('계획서');
  const query = page.waitForRequest((request) => {
    const url = new URL(request.url());
    return url.pathname === '/api/posts' && url.searchParams.get('search') === '계획서';
  });
  await search.press('Enter');
  const params = new URL((await query).url()).searchParams;
  expect(params.get('category')).toBe('CLASS_MATERIAL');
  expect(params.get('hasAttachment')).toBe('true');
  expect(params.get('materialType')).toBe('IEP');
  await expect(page.getByText('조건에 맞는 자료가 없어요.')).toBeVisible();
});

test('비회원이 글쓰기를 열면 로그인 화면으로 이동하고 원래 경로를 유지한다', async ({ page }) => {
  await page.goto('/posts/new');
  await expect(page).toHaveURL(/\/login\?redirect=%2Fposts%2Fnew$/);
  await expect(page.getByPlaceholder('이메일을 입력하세요')).toBeVisible();
  await expect(page.locator('input[type="password"]')).toBeVisible();
});
