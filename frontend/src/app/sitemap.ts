import { MetadataRoute } from 'next';

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.teacherlounge.co.kr').trim();
const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api').trim();

// 참고: 과거엔 INDEXABLE_CATEGORIES 별로 /posts?category=XXX URL을 sitemap에 넣었으나,
// 네이버는 sitemap 내 쿼리스트링 URL을 "올바른 형식 아님"으로 거부함.
// → /posts 대표 URL만 남기고 개별 게시글 URL로 인덱싱 유도.
// 향후 path 기반 라우팅(/posts/category/[name]) 도입 시 sitemap에 다시 추가 가능.

interface SitemapPost {
  id: string;
  createdAt: string; // 백엔드 sort 옵션: createdAt | viewCount | likeCount (updatedAt 미지원)
  category: string;
}

// 백엔드 PaginationDto의 limit 최대값 (초과하면 400)
const PAGE_SIZE = 100;
// sitemap 파일 하나의 URL 한도(50,000)를 넘지 않도록 제한
const MAX_PAGES = 100;

async function fetchPostPage(page: number) {
  // 파라미터명: sort (not sortBy), order (not sortOrder) — NestJS PaginationDto 기준
  // forbidNonWhitelisted: true 설정으로 잘못된 파라미터명은 400 반환됨
  const res = await fetch(
    `${API_URL}/posts?limit=${PAGE_SIZE}&page=${page}&sort=createdAt&order=desc`,
    {
      next: { revalidate: 3600 }, // 1시간마다 재생성
      signal: AbortSignal.timeout(5000), // 5초 타임아웃 (빌드/크롤링 지연 방지)
    },
  );
  if (!res.ok) throw new Error(`posts API ${res.status}`);
  // 응답 구조: { data: PostResponseDto[], meta: { totalPages, ... } }
  const body = await res.json();
  return {
    posts: (Array.isArray(body?.data) ? body.data : []) as SitemapPost[],
    totalPages: Number(body?.meta?.totalPages) || 1,
  };
}

// 전체 게시글 조회 - 중간에 실패하면 그때까지 모은 것만 반환 (sitemap 자체가 깨지면 안 됨)
async function getPostsForSitemap(): Promise<SitemapPost[]> {
  const posts: SitemapPost[] = [];
  try {
    let totalPages = 1;
    for (let page = 1; page <= Math.min(totalPages, MAX_PAGES); page++) {
      const result = await fetchPostPage(page);
      posts.push(...result.posts);
      totalPages = result.totalPages;
    }
  } catch (error) {
    // 조용히 빠지면 알아채기 어려우므로 로그는 남김
    console.error('[sitemap] 게시글 조회 실패:', error);
  }
  return posts;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // ── 정적 페이지 ─────────────────────────────────────────────
  // 홈 URL은 trailing slash 없이 (canonical 기준)
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/faq`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/announcements`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/posts`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/jobs`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/materials`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
  ];

  // ── 동적 게시글 페이지 ────────────────────────────────────
  const posts = await getPostsForSitemap();
  const postPages: MetadataRoute.Sitemap = posts
    .filter((post) => {
      // ANONYMOUS 카테고리 제외 (익명 게시글 noindex 처리와 일관성 유지)
      if (post.category === 'ANONYMOUS') return false;
      // id 필수
      if (!post.id) return false;
      // createdAt 유효성: 잘못된 날짜 문자열이면 Invalid Date → toISOString() throw → sitemap 빌드 크래시
      if (!post.createdAt || isNaN(new Date(post.createdAt).getTime())) return false;
      return true;
    })
    .map((post) => ({
      url: `${BASE_URL}/posts/${post.id}`,
      lastModified: new Date(post.createdAt),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    }));

  return [...staticPages, ...postPages];
}
