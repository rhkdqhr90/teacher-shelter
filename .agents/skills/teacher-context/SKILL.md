---
name: teacher-context
description: 교사쉼터의 작업 이력, 배포 상태, 다음 과제를 조사할 때 사용한다. 단일 파일 구현에는 생략한다.
---

# 교사쉼터 프로젝트 현황

1. 저장소 루트에서 git status -sb와 git log -8 --oneline으로 미반영 작업과 최근 변경을 구분한다. git ls-files .github/workflows와 실제 디렉터리도 대조한다.

2. docs/ARCHITECTURE.md와 docs/KNOWN_ISSUES.md를 참고하고, 변경된 기능의 페이지·컨트롤러·테스트에서 동작을 재확인한다. .claude/CONTEXT.md와 _harness_v1_archive는 과거 기록이다.

3. 운영 상태를 묻는 경우에만 해당 커밋의 GitHub Actions 결과, Vercel 상태와 공개 /api/health의 status 및 database를 확인한다. 테스트 결과, 배포 확인 시각, 확인하지 못한 사용자 흐름을 분리해 보고한다.
