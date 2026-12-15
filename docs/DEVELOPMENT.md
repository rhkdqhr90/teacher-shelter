# 교사쉼터 개발과 검증

## 준비

루트에서 Node 22, pnpm 10을 사용한다. 두 앱에는 독립된 lockfile이 있다. 초기 설정 예시는 frontend/.env.example과 backend/.env.example에서 확인한다. 검증에는 운영 자격 증명이 필요하지 않다.

```bash
pnpm --dir backend install --frozen-lockfile
pnpm --dir backend exec prisma generate
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend exec playwright install chromium
```

## 검증 명령

| 루트 명령 | 범위 |
|---|---|
| bash scripts/verify.sh policy | 검사기 자체 테스트와 [정책 검사](SECURITY.md). 두 앱 중 하나의 TypeScript가 필요하다. |
| bash scripts/verify.sh backend | 정책, Prisma 스키마, ESLint, 테스트 포함 타입 검사, Jest, Nest 빌드 |
| bash scripts/verify.sh frontend | 정책, ESLint, TypeScript, Vitest |
| bash scripts/verify.sh browser | Next.js 빌드와 standalone 서버를 사용한 Playwright 데스크톱 및 모바일 Chromium 검사 |
| bash scripts/verify.sh all | 정책, 백엔드, 프론트엔드, 브라우저 전체를 순서대로 실행 |
| python3 scripts/check-harness.py | 문서 연결, 프로젝트 스킬 및 역할 구성 확인. Python 3.11 이상과 PyYAML 필요 |

첫 실패에서 중단되면 해당 단계부터 확인한다. all과 browser는 127.0.0.1의 3131 포트를 사용한다. Playwright 번들 대신 설치된 Chrome을 쓰려면 아래 명령으로 실행한다.

```bash
PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bash scripts/verify.sh all
```

기존 빌드를 디버깅할 때만 PLAYWRIGHT_SKIP_BUILD=1을 사용한다. 최신 변경의 빌드 성공 근거로 삼지 않는다. Firefox는 기본 검사에 포함되지 않으며 별도로 설치한 뒤 pnpm --dir frontend test:e2e --project=firefox로 확인한다.

## 작업 도구

- [AGENTS.md](../AGENTS.md)가 공통 진입점이다. Claude Code는 CLAUDE.md에서 가져온다. 전용 스킬은 .agents/skills/teacher-*에 있고 .claude/skills의 상대 링크가 같은 원본을 사용한다. 예를 들어 Codex에서는 `$teacher-test 자료실 검색을 검증해`, Claude Code에서는 `/teacher-test 자료실 검색을 검증해`로 요청한다.
- 필요할 때 teacher-reviewer, teacher-test-writer, teacher-verifier 역할을 선택한다. 각 역할의 범위는 지침이며 격리된 권한 경계는 아니다. 기본 흐름에서 별도 에이전트를 자동으로 실행하지 않는다.
- 새 체크아웃에서 선택 외부 스킬을 복원하려면 Codex의 skill-installer가 있는 환경에서 bash scripts/install-skills.sh를 실행한다. [OpenAI](https://github.com/openai/skills)의 gh-fix-ci, playwright, security-best-practices와 [Superpowers](https://github.com/obra/superpowers)의 systematic-debugging, test-driven-development, verification-before-completion을 지정한 커밋에서 가져온다. 기존 설치는 유지하고 전역 설정을 바꾸지 않는다. 외부 스킬은 Git에서 제외하며 CI 실행에 필요하지 않다.
- 프로젝트 설정과 역할을 변경했다면 새 세션에서 인식 여부를 확인한다. 스킬 검증에는 Python 환경에 PyYAML 6.0.3을 설치한다. 테스트와 진단을 위해 실제 사용자 자료나 운영 인증 정보를 복사하지 않는다.

## 변경 검토

일반적인 테스트 수정은 허용한다. 기존에 검증하던 조건이 사라질 때는 대체 테스트 또는 정책 변경 근거를 명시한다. scripts/policy.json은 자동 갱신하지 않는다. 버그 수정의 경우 재현, 수정 및 동일 조건의 재검증 결과를 남긴다. 배포 경로는 [아키텍처](ARCHITECTURE.md), 알려진 한계는 [확인할 항목](KNOWN_ISSUES.md)을 참고한다.
