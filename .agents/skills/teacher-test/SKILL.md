---
name: teacher-test
description: 교사쉼터의 회귀 테스트 작성, 실패 재현, 변경 범위에 맞는 로컬 검증과 CI 결과 해석에 사용한다.
---

# 교사쉼터 테스트와 검증

1. docs/DEVELOPMENT.md의 명령 표에서 영향 범위에 맞는 모드를 선택한다. 버그는 가능하면 수정 전 실패를 재현하고 같은 조건에서 수정 후 결과를 확인한다.

2. NestJS 요청과 권한은 backend/src/posts/posts-api.spec.ts의 실제 Guard와 저장소 대체 패턴을 참고한다. UI 단위 테스트는 frontend/tests/unit, 경로 이동은 frontend/tests/e2e에서 검사한다.

3. 실패하면 가장 작은 재현부터 원인을 좁힌다. 정상적인 테스트 업데이트는 허용하고 skip, only 또는 실패 무시로 통과시키지 않는다. 통과 수, 경고, 제외된 브라우저와 대체한 외부 서비스를 적는다.
