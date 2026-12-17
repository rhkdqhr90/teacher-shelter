import { ArrowUpRight, BriefcaseBusiness, ChevronDown, NotebookPen } from 'lucide-react';
import Link from 'next/link';
import { JobSubCategory, PostCategory } from '@/features/posts/types';
import { API_URL } from '@/lib/constants';
import { isPublicPost, validEntry } from '@/lib/seo';
import type { TeacherBoard } from '@/lib/teacher-boards';

const guides = {
  [PostCategory.TEACHER_DAYCARE]: {
    title: '어린이집 알림장 예시',
    tip: '오늘 아이가 한 행동을 한 장면으로 적고, 집에서도 이어갈 수 있는 놀이를 덧붙여 보세요.',
    sample:
      '오늘은 두 손으로 종이컵을 포개다가 컵 안에 작은 공을 쏙 넣었어요. 공을 꺼낼 때마다 웃으며 다시 담았답니다. 집에서는 양말 한 켤레를 바구니에 넣고 꺼내 보셔도 좋아요.',
    question: '낮잠이나 식사 이야기가 매일 비슷해질 때 어떤 장면을 기록하시나요?',
    topic: /어린이집|보육\s*교사|표준보육과정|알림장/,
    jobs: JobSubCategory.DAYCARE,
    jobLabel: '어린이집 채용',
  },
  [PostCategory.TEACHER_SPECIAL]: {
    title: '개별화교육계획(IEP) 목표 예시',
    tip: '어떤 상황에서 무엇을 하면 목표에 도달한 것으로 볼지 적어 보세요. 아래 횟수와 지원 방법은 학생의 현재 수행 수준에 맞게 조정하세요.',
    sample:
      '미술 시간에 필요한 도구가 없을 때, 그림 카드나 말로 도구를 요청한다. 두 차시 연속으로 매 차시 다섯 번의 기회 중 네 번 이상 스스로 요청하면 목표 달성으로 기록한다.',
    question: '스스로 요청한 경우와 교사가 단서를 준 경우를 어떻게 구분해 기록하시나요?',
    topic: /특수\s*(교사|교육|학급|학교)|개별화교육|IEP|통합학급/i,
    jobs: JobSubCategory.SPECIAL_ED,
    jobLabel: '특수교사 채용',
  },
  [PostCategory.TEACHER_KINDERGARTEN]: {
    title: '놀이 관찰 기록 예시',
    tip: '아이의 말과 행동을 먼저 기록하고, 다음 놀이를 위해 준비할 것을 따로 적어 보세요.',
    sample:
      '블록으로 만든 다리 아래에 버스가 걸리자 “한 칸 더 올리자”라며 양쪽 기둥에 블록을 하나씩 얹었다. 다음 놀이 때는 높이가 다른 자동차와 종이 자를 곁에 두어야겠다.',
    question: '블록 놀이가 며칠씩 이어질 때 어떤 변화를 관찰 기록에 남기시나요?',
    topic: /유치원|누리과정|유아교육|놀이\s*중심/,
    jobs: JobSubCategory.KINDERGARTEN,
    jobLabel: '유치원 채용',
  },
};

type RelatedLink = { id: string; title: string; source: string };

export async function relatedLinks(category: TeacherBoard): Promise<RelatedLink[]> {
  // 세 게시판이 같은 공개 목록을 공유한다. 제목과 링크 외에 작성자나 본문을 전달하지 않는다.
  try {
    const response = await fetch(`${API_URL}/posts?limit=100&page=1&sort=createdAt&order=desc`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) return [];
    const { data } = await response.json();
    if (!Array.isArray(data)) return [];
    const links: RelatedLink[] = [];
    for (const post of data) {
      if (!post || !isPublicPost(post) || !validEntry(post)) continue;
      if (post.category !== PostCategory.INFO && post.category !== PostCategory.KNOWHOW) continue;
      if (typeof post.title !== 'string' || !guides[category].topic.test(post.title)) continue;
      if (links.some((link) => link.id === post.id)) continue;
      links.push({
        id: post.id,
        title: post.title,
        source: post.category === PostCategory.INFO ? '정보공유' : '노하우',
      });
      if (links.length === 2) break;
    }
    return links;
  } catch {
    return [];
  }
}

export async function TeacherGuide({ category }: { category: TeacherBoard }) {
  const guide = guides[category];
  const links = await relatedLinks(category);
  return (
    <section aria-label="교사별 길잡이" className="text-foreground mt-3 text-sm">
      <details className="group border-primary/25 bg-primary/5 rounded-lg border">
        <summary className="focus-visible:outline-ring flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-3 font-semibold [&::-webkit-details-marker]:hidden">
          <NotebookPen aria-hidden className="text-primary size-4 shrink-0" />
          {guide.title}
          <ChevronDown aria-hidden className="ml-auto size-4 shrink-0 group-open:rotate-180" />
        </summary>
        <div className="space-y-3 px-3 pb-3 leading-relaxed break-keep">
          <p>{guide.tip}</p>
          <blockquote className="border-primary border-l-2 pl-3">{guide.sample}</blockquote>
          <p>{guide.question}</p>
          <p className="text-muted-foreground text-xs">
            아이 이름과 기관명 등 개인을 알아볼 수 있는 정보는 빼고 질문해 주세요.
          </p>
          <Link
            href={`/posts/new?category=${category}`}
            prefetch={false}
            className="inline-block py-1 font-medium underline underline-offset-4"
          >
            이 게시판에 질문하기
          </Link>
        </div>
      </details>
      {links.length > 0 && (
        <nav aria-label="다른 게시판의 관련 글" className="mt-2">
          {links.map(({ id, title, source }) => (
            <Link
              key={id}
              href={`/posts/${id}`}
              prefetch={false}
              className="flex min-h-10 items-center gap-2 py-1 hover:underline"
            >
              <span className="bg-muted shrink-0 rounded px-1.5 py-1 text-xs">{source}</span>
              <span className="line-clamp-2 min-w-0 break-all">{title}</span>
            </Link>
          ))}
        </nav>
      )}
      <Link
        href={`/jobs?jobSubCategory=${guide.jobs}`}
        className="mt-1 inline-flex min-h-9 items-center gap-1.5 font-medium hover:underline"
      >
        <BriefcaseBusiness aria-hidden className="text-primary size-4" />
        {guide.jobLabel}
        <ArrowUpRight aria-hidden className="size-3.5" />
      </Link>
    </section>
  );
}
