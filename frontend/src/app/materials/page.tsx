import { Metadata } from 'next';
import { MaterialsContent } from './materials-content';

const TITLE = '특수교육 자료실 - IEP 서식·활동지·학부모 상담 양식 다운로드';
const DESCRIPTION =
  '특수교사·보육교사·유치원교사를 위한 자료실. 개별화교육계획(IEP) 서식, 활동지, 학부모 상담 양식, 행사 계획서 등 현장 선생님들이 공유한 hwp·hwpx·pdf·docx 파일을 검색하고 다운로드하세요.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/materials' },
  openGraph: {
    title: `${TITLE} | 교사쉼터`,
    description: DESCRIPTION,
    type: 'website',
  },
};

export default function MaterialsPage() {
  return (
    <MaterialsContent>
      <section className="mb-4 pb-3 border-b border-border" aria-label="자료실 소개">
        <h1 className="text-lg font-semibold text-foreground">특수교육 자료실</h1>
        <p className="text-sm text-muted-foreground mt-1">
          IEP 서식, 활동지, 학부모 상담 양식, 행사 계획서까지. 현장 선생님들이 직접 공유한 자료를 검색하고
          내려받으세요. 파일 다운로드는 로그인 후 이용할 수 있어요.
        </p>
      </section>
    </MaterialsContent>
  );
}
