import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { isTeacherBoard } from '@/lib/teacher-boards';
import { PostsContent } from './posts-content';
import { TeacherGuide } from './teacher-guide';

const CATEGORY_SEO: Record<string, { title: string; h1: string; description: string }> = {
  FREE: {
    title: '자유게시판',
    h1: '교사 자유게시판',
    description: '특수교사, 보육교사, 유치원교사들의 자유 게시판. 교사 일상, 고민, 이야기를 자유롭게 나누세요.',
  },
  ANONYMOUS: {
    title: '교사 익명게시판',
    h1: '교사 익명게시판',
    description: '익명으로 편하게 고민을 털어놓을 수 있는 교사 전용 게시판.',
  },
  HUMOR: {
    title: '교사 유머 게시판',
    h1: '교사 유머 게시판',
    description: '선생님들의 유머, 웃픈 교단 이야기를 공유하는 게시판.',
  },
  INFO: {
    title: '교사 정보공유 게시판',
    h1: '교사 정보공유',
    description: '특수교사, 보육교사, 유치원교사를 위한 교육 정보, 정책 변경, 복지 정보를 공유하는 게시판.',
  },
  KNOWHOW: {
    title: '교사 노하우 공유',
    h1: '교사 노하우 공유',
    description: '현장 교사들의 수업 노하우, 학급 운영 팁, 학부모 대응 노하우를 나누는 게시판.',
  },
  CLASS_MATERIAL: {
    title: '수업자료 공유 게시판',
    h1: '수업자료 공유',
    description: '특수교사, 보육교사, 유치원교사의 수업자료, 활동지, 교구 아이디어를 공유하는 게시판.',
  },
  CERTIFICATION: {
    title: '교사 자격증 게시판',
    h1: '교사 자격증 정보',
    description: '특수교사 2급, 보육교사 자격증 취득 방법, 시험 준비, 승급 정보를 공유하는 게시판.',
  },
  SCHOOL_EVENT: {
    title: '학교행사 게시판',
    h1: '학교행사 아이디어 공유',
    description: '운동회, 발표회, 학급 파티 등 학교·어린이집 행사 아이디어와 후기를 공유하는 게시판.',
  },
  PARENT_COUNSEL: {
    title: '학부모상담 게시판',
    h1: '학부모상담 노하우',
    description: '어려운 학부모 상담, 민원 대처법, 학부모 소통 노하우를 나누는 게시판.',
  },
  TEACHER_DAYCARE: {
    title: '보육교사 커뮤니티 · 어린이집 알림장과 부모 상담',
    h1: '보육교사 커뮤니티',
    description:
      '어린이집 선생님들과 알림장 작성법, 신입 원아 적응과 부모 상담 경험을 나눠 보세요. 알림장 예시와 보육교사 채용 정보도 확인할 수 있어요.',
  },
  TEACHER_SPECIAL: {
    title: '특수교사 커뮤니티 · IEP 작성과 통합교육',
    h1: '특수교사 커뮤니티',
    description:
      '특수학교와 특수학급 선생님들이 개별화교육계획(IEP) 목표 작성, 통합학급 협력 수업과 관찰 기록 방법을 나누는 곳입니다.',
  },
  TEACHER_KINDERGARTEN: {
    title: '유치원교사 커뮤니티 · 놀이 관찰 기록과 누리과정',
    h1: '유치원교사 커뮤니티',
    description:
      '유치원 선생님들과 놀이 관찰 기록을 쓰는 법과 누리과정 수업 아이디어를 나눠 보세요. 놀이 기록 예시와 유치원 채용 정보도 살펴보세요.',
  },
  LEGAL_QNA: {
    title: '교사 법률·권익 Q&A',
    h1: '교사 법률·권익 Q&A',
    description: '교육 현장의 법률 문제, 교권 침해 대응, 교사 권익 관련 질문과 정보를 나누는 게시판.',
  },
};

interface PostsPageProps {
  searchParams: Promise<{ category?: string | string[]; page?: string; q?: string }>;
}

function board(category?: string | string[]) {
  const key = Array.isArray(category) ? category[0] : category;
  return key && Object.hasOwn(CATEGORY_SEO, key) ? { ...CATEGORY_SEO[key], key } : null;
}

export async function generateMetadata({ searchParams }: PostsPageProps): Promise<Metadata> {
  const { category, page, q } = await searchParams;
  const seo = board(category);
  const params = new URLSearchParams();
  if (seo) params.set('category', seo.key);
  if (page && /^\d+$/.test(page) && Number(page) > 1 && Number(page) <= 1000) {
    params.set('page', String(Number(page)));
  }
  const metadata = publicMetadata(
    params.size ? `/posts?${params}` : '/posts',
    seo?.title ?? '교사 커뮤니티 게시판',
    seo?.description ??
      '특수교사, 보육교사, 어린이집 교사, 유치원교사를 위한 자유게시판과 정보공유, 노하우, 구인구직 게시판입니다.',
  );
  if (seo?.key === 'ANONYMOUS') return { ...metadata, robots: { index: false, follow: false } };
  return q ? { ...metadata, robots: { index: false, follow: true } } : metadata;
}

export default async function PostsPage({ searchParams }: PostsPageProps) {
  const { category, page, q } = await searchParams;
  const seo = board(category);

  const h1 = seo?.h1 ?? '교사 커뮤니티 게시판';
  const description =
    seo?.description ??
    '특수교사, 보육교사, 어린이집 교사, 유치원교사를 위한 커뮤니티. 자유게시판, 정보공유, 구인구직.';

  return (
    <PostsContent>
      <section className="border-border mb-4 border-b pb-3" aria-label="게시판 소개">
        <h1 className="text-foreground text-lg font-semibold">{h1}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{description}</p>
        {seo && isTeacherBoard(seo.key) && !q && (!page || page === '1') && (
          <TeacherGuide category={seo.key} />
        )}
      </section>
    </PostsContent>
  );
}
