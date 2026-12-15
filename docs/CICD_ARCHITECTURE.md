# 교사쉼터 CI/CD

운영 절차와 복구 방법은 [배포 가이드](../DEPLOYMENT.md), 애플리케이션 구조는 [아키텍처](ARCHITECTURE.md)를 따른다.

| 워크플로 | 실행 범위 | 확인 사항 |
|---|---|---|
| [공통 지침](../.github/workflows/harness.yml) | main 대상 PR 및 main push | 문서 링크, 스킬, 역할, 셸 문법 |
| [웹](../.github/workflows/frontend.yml) | 웹·스크립트·해당 워크플로 변경 | 정책, ESLint, 타입, Vitest, standalone 빌드 및 데스크톱·모바일 Playwright |
| [API](../.github/workflows/deploy.yml) | 백엔드·Compose·Nginx·해당 워크플로 변경, PR의 스크립트 변경, 수동 실행 | 정책, Prisma, 타입, Jest, 빌드. 배포 대상이면 GHCR 업로드와 네이버 클라우드 교체 |
| [운영 상태](../.github/workflows/monitor.yml) | 매시간 17분 예약 및 수동 실행 | 공개 API의 DB 연결, 웹 홈과 자료실의 상태 코드와 제목 |

웹 배포는 [Vercel 설정](../frontend/vercel.json)을 사용한다. API 이미지와 웹은 독립적으로 배포되며 한쪽 성공만으로 서비스 전체가 정상이라고 판단하지 않는다.

## 운영 상태 판정

GitHub 러너에서 [점검 스크립트](../scripts/check-production.mjs)를 실행한다. 각 요청은 12초 제한이며 실패 시 10초 간격으로 최대 3회 시도한다. API는 HTTP 200, status=ok, database=connected를 모두 요구한다. 하나라도 계속 실패하면 워크플로가 실패한다. 알림 수신 여부는 GitHub Actions 개인 알림 설정에 따른다. 별도 메일이나 메신저는 발송하지 않는다.

실패 시 해당 실행의 대상과 시각을 먼저 확인한다. node scripts/check-production.mjs로 재확인한 뒤 API 장애, DB 장애, 웹 배포 문제를 구분한다. 이 검사는 로그인이나 실제 회원 데이터 조회를 수행하지 않는다.
