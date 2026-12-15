# 교사쉼터 핵심 동작

아래 계약을 바꿀 때는 호출자와 해당 회귀 테스트도 함께 갱신한다. API 경로에는 /api 접두사가 붙는다.

| 영역 | 지켜야 할 동작 | 확인 위치 |
|---|---|---|
| 로그인 | 성공 응답에는 접근 토큰, HttpOnly 쿠키에는 갱신 토큰을 보낸다. 갱신 토큰은 해시로 저장한다. | auth.controller.ts, auth.service.ts |
| 관리자 | /admin 컨트롤러는 JWT 인증, RolesGuard와 ADMIN을 사용한다. 통계는 비회원 401, 일반 회원 403, 관리자 200이다. | admin.controller.ts, roles.guard.ts |
| 문의 | 비회원도 접수할 수 있다. GET /inquiries/my의 목록과 총 개수는 인증된 요청자의 ID로 한정한다. | inquiries.controller.ts, inquiries.service.ts |
| 메일 | 문의 제목·본문 등 사용자 입력은 HTML에 넣기 전에 이스케이프한다. | mail.service.ts |
| 익명 글 | authorId는 null, 삭제 권한 확인용 anonymousAuthorId와 ipHash는 내부 저장한다. 공개 응답의 author는 null이고 식별 필드는 제외한다. | posts.service.ts, post-response.dto.ts |
| 익명 글 변경 | 작성자도 수정할 수 없다. 삭제 권한은 anonymousAuthorId로 검사하고 이 값이 없는 과거 글에서만 IP 해시를 비교한다. | PostsService.update, remove |
| 자료실 | CLASS_MATERIAL에서 첨부가 있는 공개 글을 유형과 검색어로 조회한다. 수정 시 첨부 목록 생략은 유지, 빈 배열은 전체 삭제다. | materials-content.tsx, PostsService.findAll, update |
| 첨부 | GET /posts/:id/attachments/:attachmentId는 로그인이 필요하며 두 ID가 모두 맞아야 한다. 원본 한글 이름을 유지한다. | PostsController.downloadAttachment, PostsService.downloadAttachment |

## 검증 범위

- [API 통합 테스트](../backend/src/posts/posts-api.spec.ts)는 실제 HTTP 요청, DTO, 인증·권한 가드와 서비스 로직을 실행한다. Prisma, 파일 저장소와 관리자 통계 응답 등은 대체한다. 조회 조건 검증은 실제 DB 행 격리 검증과 구분한다.
- [메일 테스트](../backend/src/mail/mail.service.spec.ts)는 외부로 발송하지 않고 메일 HTML을 검사한다.
- [브라우저 테스트](../frontend/tests/e2e/home.spec.ts)는 API 응답을 대체하고 데스크톱·모바일에서 홈, 자료실 검색, 글쓰기 로그인 이동을 검사한다.
- [화면 단위 테스트](../frontend/tests/unit)는 로그인 분기, 자료실 표시와 미연동 관리자 작업을 확인한다. 레거시 익명 글의 IP 비교와 실제 운영 Nginx 설정은 별도 확인이 필요하다.
