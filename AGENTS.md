# 교사쉼터 작업 지침

특수·보육·유치원 교사 커뮤니티다. 사용자에게 한국어로 변경 결과와 확인 범위를 전달한다.
루트에 통합 패키지는 없다. Node 22와 pnpm 10을 사용하며 frontend, backend에서 각각 의존성을 관리한다.

## 작업 시작

- git status -sb로 기존 변경과 새 파일을 확인하고 요청 범위를 유지한다. 이전 작업과 사용자의 변경을 보존한다.
- 구조는 [아키텍처](docs/ARCHITECTURE.md), 동작은 [서비스 명세](docs/SPEC.md), 검증은 [개발 가이드](docs/DEVELOPMENT.md)를 참고한다. 과거 문서나 _harness_v1_archive의 예시와 다르면 실제 코드와 테스트를 대조한다.
- 작업에 맞는 .agents/skills/teacher-*/SKILL.md만 선택해 읽는다. 공통 지침과 다르게 동작해야 하는 변경은 이유와 영향 범위를 설명한다.

| 작업 | 전용 스킬 |
|---|---|
| 현황 파악 | teacher-context |
| NestJS, Prisma | teacher-backend |
| Next.js 상태, 화면, 검색 노출 | teacher-frontend, teacher-ui, teacher-seo 중 해당 항목 |
| 권한, 개인정보, 파일 | teacher-security |
| 테스트, 변경 리뷰, 배포 점검 | teacher-test, teacher-review, teacher-deploy 중 해당 항목 |

## 구현과 확인

- 오류는 재현 조건을 먼저 찾고, 동작 변경에는 관련 테스트를 추가하거나 갱신한다. 검증 범위를 줄이는 변경은 사유와 대체 검증을 남긴다.
- 계정·역할·익명성·파일 접근은 [보안 지침](docs/SECURITY.md)에 따라 허용과 거부 양쪽을 확인한다. 실제 토큰, 운영 개인정보, .env 내용을 출력하지 않는다.
- 인증, DB 스키마, Nginx, CI 변경은 영향받는 호출자와 구버전 호환 여부를 확인한다. 로컬 검증과 운영 배포는 구분한다. 요청에 없는 배포나 데이터 변경은 실행하지 않는다.
- 저장소 루트에서 변경에 맞게 bash scripts/verify.sh backend 또는 frontend를 실행한다. 사용자 동선 변경은 browser, 양쪽 변경은 all을 사용한다. 문서나 스킬만 바뀌면 python3 scripts/check-harness.py로 확인한다.
- 실행 명령과 결과, 미검증 범위, 모의 응답 사용 여부를 보고한다. 테스트나 빌드가 통과해도 운영 반영 여부는 별도로 확인한다.
