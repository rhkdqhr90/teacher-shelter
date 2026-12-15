---
name: teacher-backend
description: 교사쉼터의 NestJS 11 API, Prisma 6 모델, DTO와 서비스 로직을 구현하거나 수정할 때 사용한다.
---

# 교사쉼터 백엔드

1. backend/src/main.ts의 /api 접두사와 전역 ValidationPipe 설정을 확인한다. 기능 폴더에서 controller → dto → service → 응답 DTO 순으로 입력, 권한, 반환 범위를 추적한다.

2. 새 문자열 입력에는 용도에 맞는 길이 제한을 두고, 신규 공개 라우트라면 scripts/policy.json에 메서드와 경로 및 변경 근거를 남긴다. 기존 호출자의 생략값, 빈 배열, null을 구분한다.

3. DB 변경은 backend/prisma/schema.prisma와 기존 마이그레이션을 확인한다. 이전 서버가 새 스키마와 잠시 공존하므로 호환성을 검토한다. 로컬 검증에 운영 DB를 쓰지 않는다.

4. 변경한 API를 사용하는 frontend/src/features 또는 lib의 타입과 직렬화도 확인하고 bash scripts/verify.sh backend를 실행한다.
