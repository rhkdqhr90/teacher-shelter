# 교사쉼터 운영 배포

## 운영 원칙

네이버 클라우드 서버는 2026-12-15 확인 기준 1 vCPU, 운영체제에서 인식하는 메모리 약 961MiB다. 빌드와 회귀 테스트는 로컬 및 CI에서 실행한다. 운영 서버는 GitHub Container Registry에서 완성된 linux/amd64 이미지를 내려받는다. dist를 Git에 포함하거나 서버에서 패키지 설치와 이미지 빌드를 실행하지 않는다.

- 서버 작업 경로는 /app이다. 서버에서 추적 파일을 직접 수정하면 다음 배포의 fast-forward가 실패할 수 있다.
- 기능 변경은 PR에서 [검증 절차](docs/DEVELOPMENT.md)를 통과한 뒤 main에 반영한다. API를 먼저 확장하고 이전 웹 버전과 호환되는지 확인한다.
- API 변경 시 backend/src/config와 docker-compose.yml, 루트 및 backend의 .env.example을 함께 대조한다. 실제 비밀값이나 전체 환경 설정 출력은 로그에 남기지 않는다.
- 새 마이그레이션이 있다면 실행 전 복원 가능한 백업과 이전 API의 호환성을 확인한다. 마이그레이션 중에는 기존 API가 계속 응답한다.

## 자동 배포

1. 웹은 Vercel에서 테스트와 Next.js 빌드를 실행한다. GitHub Actions의 브라우저 검증은 별도 작업이다.
2. [백엔드 워크플로](.github/workflows/deploy.yml)는 main의 백엔드·Nginx·Compose·워크플로 변경 또는 수동 실행 시 GitHub에서 검증 후 이미지를 만든다. PR에서는 서버에 접속하지 않는다.
3. 서버에서 main을 fast-forward한 뒤 backend 이미지를 pull한다. 새 이미지로 prisma migrate deploy를 실행하고 성공한 경우에만 backend 컨테이너를 교체한다.
4. 내부 기동 확인 후 nginx/nginx.conf.template을 렌더링하고 nginx -t 통과 시 reload한다. 단일 API 교체로 짧은 중단이 가능하다.
5. GitHub 러너에서 공개 /api/health 응답 본문까지 확인한다. 웹과 API 배포 완료 후 로컬에서도 node scripts/check-production.mjs로 확인한다.

## 장애 확인과 복구

- GitHub Actions에서 실패 단계와 SHA를 확인한다. 서버 상태는 /app에서 git rev-parse HEAD, docker compose ps, df -h /app, free -m으로 확인한다. 구성 파일에 표시된 각 컨테이너 상한을 서버 전체 용량으로 해석하지 않는다.
- pull 실패 시 git status --short로 서버 변경을 확인한다. 임의 초기화하지 않는다. GHCR 실패 시 인증·연결 상태와 태그를 확인하며 기존 컨테이너를 유지한다.
- 기동 실패 시 dist/src/main.js, 로그 디렉터리의 소유권, DB 연결, 마이그레이션 상태 순으로 확인한다. Nginx에서 직접 제공하는 /health는 API 상태를 검증하지 않는다.
- 웹은 Vercel의 이전 정상 배포를 확인한다. API는 DB 호환성을 검토한 뒤 문제가 된 커밋을 되돌리는 변경을 PR로 검증하고 정상 이미지를 재배포한다. 코드 복구가 스키마와 데이터까지 되돌리지는 않는다.
- 로그인 장애는 COOKIE_DOMAIN, ALLOWED_ORIGINS와 HTTPS 쿠키 전달을 확인한다. 인증서 오류는 certbot_data 마운트와 갱신 로그를 점검한다.

## 데이터 보존과 백업 점검

PostgreSQL과 업로드는 서로 다른 영속 볼륨에 있다. 볼륨을 삭제하는 Compose 종료 옵션이나 볼륨 일괄 정리는 사용하지 않는다. 데이터 보존과 백업은 따로 확인한다.

1. 서버의 예약 작업, 백업 서비스, 클라우드 콘솔에서 각 볼륨의 백업 대상과 주기를 확인한다. 최신 성공 시각, 보관 기한과 서버 외부 저장 위치를 기록한다.
2. DB 논리 백업은 일관된 PostgreSQL 덤프를 사용한다. 파일은 uploads_data 전체와 인증 서류 복호화에 필요한 키의 별도 보관 여부를 확인한다. 운영 데이터나 키를 Git과 CI 아티팩트로 전송하지 않는다.
3. 복구는 격리된 PostgreSQL과 독립된 업로드 경로에서 실시한다. 스키마와 테이블 건수, 첨부 참조와 파일 존재 여부를 확인한다. 운영 DB에 덤프를 덮어쓰지 않는다.
4. 백업 성공 이력이나 격리 복구 결과가 없으면 확인되지 않은 항목으로 기록한다. 예약 존재만으로 복구 가능하다고 보고하지 않는다.

## 환경변수 목록

### 프론트엔드 (Vercel)

| 변수명 | 값 | 설명 |
|--------|-----|------|
| `NEXT_PUBLIC_API_URL` | `https://api.teacherlounge.co.kr/api` | 백엔드 API URL |
| `NEXT_PUBLIC_APP_URL` | `https://teacherlounge.co.kr` | 프론트엔드 URL (robots.ts, sitemap.ts) |
| `NEXT_PUBLIC_SITE_URL` | `https://teacherlounge.co.kr` | metadataBase, canonical, JSON-LD, RSS 피드 기준 URL |
| `AUTH_SECRET` | `<openssl rand -base64 32>` | Auth.js 시크릿 |

### 백엔드 (docker-compose.yml)

```yaml
NODE_ENV: production
DATABASE_URL: postgresql://...
JWT_SECRET: ${JWT_SECRET}
REFRESH_TOKEN_SECRET: ${REFRESH_TOKEN_SECRET}
IP_HASH_SALT: ${IP_HASH_SALT}
ALLOWED_ORIGINS: ${ALLOWED_ORIGINS}
SMTP_HOST: ${SMTP_HOST}
SMTP_PORT: ${SMTP_PORT:-587}
SMTP_USER: ${SMTP_USER}
SMTP_PASS: ${SMTP_PASS}
SMTP_FROM: ${SMTP_FROM}
ADMIN_EMAIL: ${ADMIN_EMAIL:-}
REDIS_HOST: redis
REDIS_PORT: 6379
REDIS_PASSWORD: ${REDIS_PASSWORD}
FILE_ENCRYPTION_KEY: ${FILE_ENCRYPTION_KEY}
FRONTEND_URL: ${FRONTEND_URL:-https://teacherlounge.co.kr}
COOKIE_DOMAIN: ${COOKIE_DOMAIN:-.teacherlounge.co.kr}
ALLOWED_REDIRECT_ORIGINS: ${ALLOWED_REDIRECT_ORIGINS:-https://teacherlounge.co.kr,https://www.teacherlounge.co.kr}
```

### OAuth (선택)

아래 항목은 공급자 연동 시 필요한 설정이다. 현재 루트 Compose의 backend 환경에는 전달되지 않는다.

| 변수명 | 설명 |
|--------|------|
| `GOOGLE_CLIENT_ID` | Google OAuth 클라이언트 ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 시크릿 |
| `GOOGLE_CALLBACK_URL` | `https://api.teacherlounge.co.kr/api/auth/google/callback` |
| `KAKAO_CLIENT_ID` | Kakao OAuth 클라이언트 ID |
| `KAKAO_CLIENT_SECRET` | Kakao OAuth 시크릿 |
| `KAKAO_CALLBACK_URL` | `https://api.teacherlounge.co.kr/api/auth/kakao/callback` |
| `NAVER_CLIENT_ID` | Naver OAuth 클라이언트 ID |
| `NAVER_CLIENT_SECRET` | Naver OAuth 시크릿 |
| `NAVER_CALLBACK_URL` | `https://api.teacherlounge.co.kr/api/auth/naver/callback` |

### 중요한 것들

| 변수 | 값 | 빠지면 |
|------|-----|--------|
| `COOKIE_DOMAIN` | `.teacherlounge.co.kr` | 로그인 안 됨 |
| `ALLOWED_ORIGINS` | `https://teacherlounge.co.kr,...` | API 호출 안 됨 |
| `FRONTEND_URL` | `https://teacherlounge.co.kr` | OAuth 리다이렉트 실패 |

---

## Docker Volume 이름

Docker Compose가 `/app`에서 실행되면 volume 이름에 `app_` prefix가 붙음:

| docker-compose.yml | 실제 이름 |
|-------------------|-----------|
| `postgres_data` | `app_postgres_data` |
| `certbot_data` | `app_certbot_data` |
| `uploads_data` | `app_uploads_data` |

**확인 방법:**
```bash
docker volume ls
```
