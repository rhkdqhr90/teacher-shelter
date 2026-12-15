---
name: teacher-deploy
description: 교사쉼터의 Vercel, GitHub Actions, Docker Compose, Nginx 배포 준비나 운영 상태 점검에 사용한다.
---

# 교사쉼터 배포 점검

1. docs/ARCHITECTURE.md의 배포 경로와 .github/workflows/deploy.yml을 확인한다. 변경 대상 SHA를 기록하고 frontend/vercel.json과 backend/Dockerfile의 실제 빌드 명령을 대조한다.

2. 기존 API가 실행되는 동안 마이그레이션이 먼저 수행된다. 파괴적 스키마 변경과 롤백 영향, nginx/nginx.conf.template 재생성 순서를 점검한다.

3. 검증 요청에는 읽기 전용으로 응답한다. 사용자가 배포를 요청한 범위에서만 운영 변경을 수행한다. 배포 후 커밋별 상태와 /api/health 본문의 status=ok, database=connected 및 관련 공개 페이지를 확인한다. 실패 시 재시도 전 로그와 변경 시점을 대조한다.
