import { afterEach, expect, it, vi } from 'vitest';
import { relatedLinks } from '@/app/posts/teacher-guide';
import { PostCategory } from '@/features/posts/types';

afterEach(() => vi.unstubAllGlobals());

it('관련 글은 직군에 맞는 공개 정보와 노하우만 두 건까지 연결한다', async () => {
  const post = {
    category: 'INFO',
    isAnonymous: false,
    id: 'first',
    title: '특수교사 수업',
    createdAt: '2026-12-01',
    author: { nickname: '테스트' },
    content: '본문',
  };
  const data = [
    null,
    { ...post, id: 'hidden', isAnonymous: true },
    { ...post, id: 'missing', isAnonymous: undefined },
    { ...post, id: 'other', title: '어린이집 알림장' },
    { ...post, id: 'anonymous', category: 'ANONYMOUS' },
    { ...post, id: 'free', category: 'FREE' },
    { ...post, id: '../new' },
    post,
    post,
    { ...post, id: 'second', title: 'IEP 관찰 기록', category: 'KNOWHOW' },
    { ...post, id: 'third' },
  ];
  vi.stubGlobal('fetch', async () => Response.json({ data }));
  expect(await relatedLinks(PostCategory.TEACHER_SPECIAL)).toEqual([
    { id: 'first', source: '정보공유', title: '특수교사 수업' },
    { id: 'second', source: '노하우', title: 'IEP 관찰 기록' },
  ]);
  expect(await relatedLinks(PostCategory.TEACHER_DAYCARE)).toEqual([
    { id: 'other', source: '정보공유', title: '어린이집 알림장' },
  ]);
  expect(await relatedLinks(PostCategory.TEACHER_KINDERGARTEN)).toEqual([]);
});

it('공개 API 장애나 응답 형식 오류로 게시판 렌더링이 중단되지 않는다', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ data: {} })),
  );
  for (let i = 0; i < 3; i++) expect(await relatedLinks(PostCategory.TEACHER_DAYCARE)).toEqual([]);
});
