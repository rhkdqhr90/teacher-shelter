---
name: teacher-frontend
description: 교사쉼터 Next.js App Router 화면에서 API 연동, 인증 상태, 데이터 갱신 동작을 변경할 때 사용한다.
---

# 교사쉼터 프론트엔드

1. frontend/src/app에서 해당 경로의 page와 클라이언트 컴포넌트를 구분한다. 검색 파라미터 변경과 뒤로 가기, 로딩·오류·빈 결과를 확인한다.

2. 서버 데이터는 features 안의 service와 React Query 훅을 따라가며 lib/query-config.ts의 키에 필터와 페이지가 모두 반영되는지 본다. 쓰기 후 영향을 받는 목록과 상세 캐시를 갱신한다.

3. 인증은 lib/api-client.ts, lib/auth-api.ts와 stores/auth-store.ts를 함께 확인한다. 초기화 중과 비회원을 구분하고 로그인 후 원래 화면 복귀를 검사한다.

4. bash scripts/verify.sh frontend로 확인한다. 라우팅, SSR 또는 인증 경로 변경 시 browser 검증을 추가한다.
