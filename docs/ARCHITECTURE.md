# 교사쉼터 구조

## 웹과 API

- frontend는 Next.js 15 App Router, React 19, Tailwind 4를 쓴다. 페이지는 src/app, 공통 레이아웃은 src/components/layout, 도메인은 src/features에 있다.
- 브라우저 요청은 frontend/src/lib/api-client.ts와 도메인 서비스, React Query를 거친다. JWT 접근 토큰은 Zustand 메모리, 갱신 토큰은 HttpOnly 쿠키에서 관리한다. 서버 렌더링과 브라우저의 API 주소는 각 호출 위치에서 확인한다.
- backend는 NestJS 11과 Prisma 6.10을 쓴다. src/main.ts에서 /api와 DTO 검증을 적용하고 src/app.module.ts에서 기능 모듈, 공통 요청 제한, 스케줄러를 연결한다. PostgreSQL이 주 저장소이며 Redis는 OAuth 상태 등에 쓰인다.
- 대표 경로는 /materials → usePosts → postsApi.getPosts → GET /api/posts → PostsService.findAll → PostResponseDto다. 자료 다운로드는 인증이 필요한 별도 엔드포인트를 사용한다.

## 운영 경로

| 구분 | 기준 파일 | 확인할 부분 |
|---|---|---|
| 웹 | frontend/vercel.json, frontend/next.config.ts | Vercel 설치와 테스트, Next 빌드, API rewrite, SSR 외부 패키지 |
| 웹 CI | .github/workflows/frontend.yml | 프론트 검사와 브라우저 빌드·검증 |
| API CI와 배포 | .github/workflows/deploy.yml | PR은 검증만 실행. 대상 경로의 main push 및 수동 실행에서 이미지 빌드와 서버 배포 |
| 서버 | docker-compose.yml, backend/Dockerfile | GHCR 이미지, PostgreSQL 16, Redis 7, 업로드 볼륨 |
| 프록시 | nginx/nginx.conf.template | HTTPS, 공개 이미지, 보호 파일 차단, API 전달 |

운영 서버에서는 기존 API가 응답하는 동안 새 이미지로 마이그레이션한 뒤 백엔드를 교체한다. 기동 확인 후 Nginx 설정을 다시 생성하고 검사한 뒤 reload한다. GitHub 러너가 공개 API의 DB 연결을 재확인한다. 단일 백엔드 교체 중 짧은 중단이 가능하다. 마이그레이션은 구버전의 읽기·쓰기를 고려한다.

GitHub Actions는 루트 .github/workflows를 기준으로 확인한다. frontend와 backend 아래의 별도 워크플로 파일이나 과거 배포 문서만으로 운영 절차를 판단하지 않는다. Vercel과 GitHub Actions의 결과는 독립적이다.
