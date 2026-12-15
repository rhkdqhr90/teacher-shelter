import { Download, FileText, Shield, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function PrivacyAdminPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">개인정보 관리</h2>
        <p className="text-muted-foreground">개인정보 처리 기준과 현재 사용할 수 있는 관리 기능을 확인하세요.</p>
      </div>

      <section className="border-border bg-card rounded-lg border p-5">
        <h3 className="flex items-center gap-2 font-semibold">
          <Shield className="text-primary h-5 w-5" aria-hidden />
          개인정보 처리방침
        </h3>
        <p className="text-muted-foreground my-3 text-sm">
          수집 항목, 보유 기간과 회원 탈퇴 시 처리 기준은 공개된 처리방침에서 확인할 수 있습니다.
        </p>
        <Link className="text-primary text-sm underline underline-offset-2" href="/privacy">
          개인정보 처리방침 보기
        </Link>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="border-border bg-card space-y-4 rounded-lg border p-5">
          <h3 className="flex items-center gap-2 font-semibold">
            <Download className="text-primary h-5 w-5" aria-hidden />
            데이터 내보내기
          </h3>
          <p className="text-muted-foreground text-sm">
            이 화면에서는 개인정보를 포함한 전체 백업 파일을 생성할 수 없습니다.
          </p>
          <Button variant="outline" disabled>
            데이터 내보내기
          </Button>
        </section>

        <section className="border-border bg-card space-y-4 rounded-lg border p-5">
          <h3 className="flex items-center gap-2 font-semibold">
            <Trash2 className="text-primary h-5 w-5" aria-hidden />
            데이터 정리
          </h3>
          <p className="text-muted-foreground text-sm">
            이 화면에서는 보유 기간이 지난 개인정보를 일괄 삭제할 수 없습니다.
          </p>
          <Button variant="outline" disabled>
            데이터 정리 실행
          </Button>
        </section>
      </div>

      <section className="border-border bg-card space-y-3 rounded-lg border p-5">
        <h3 className="flex items-center gap-2 font-semibold">
          <FileText className="text-primary h-5 w-5" aria-hidden />
          감사 로그
        </h3>
        <p className="text-muted-foreground text-sm">
          개인정보 접근 및 처리 기록의 통합 조회는 아직 지원하지 않습니다.
        </p>
      </section>
    </div>
  );
}
