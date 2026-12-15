---
name: teacher-seo
description: 교사쉼터 공개 페이지의 메타데이터, 검색 노출, 사이트맵과 RSS를 수정하거나 검증할 때 사용한다.
---

# 교사쉼터 검색 노출

1. frontend/src/app/layout.tsx 및 페이지 metadata의 canonical, Open Graph와 구조화 데이터를 비교한다. NEXT_PUBLIC_SITE_URL과 NEXT_PUBLIC_APP_URL이 서로 다른 도메인을 가리키지 않는지 확인한다.

2. sitemap.ts의 페이지 크기는 backend/src/posts/dto/pagination.dto.ts의 최대 100개와 맞춘다. robots.ts, feed.xml/route.ts의 공개 범위와 XML 이스케이프를 확인한다.

3. 빌드 후 HTML 원문과 /sitemap.xml, /feed.xml을 확인한다. API 연결 실패로 정적 항목만 생성된 경우 검색 노출 검증이 끝났다고 보고하지 않는다. 실제 색인 여부와 HTML 출력은 별도로 구분한다.
