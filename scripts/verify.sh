#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

policy_checks() {
  node --test scripts/*.test.mjs
  node scripts/check-policy.mjs
}

backend_checks() (
  cd backend
  # validate는 DB에 접속하지 않는다. CI에는 운영 환경 변수를 전달하지 않는다.
  DATABASE_URL=postgresql://localhost:5432/validation pnpm exec prisma validate
  pnpm lint
  pnpm exec tsc --noEmit --incremental false
  pnpm test --runInBand
  pnpm build
)

frontend_checks() (
  cd frontend
  pnpm lint
  pnpm type-check
  pnpm test run
)

browser_checks() (
  cd frontend
  pnpm test:e2e --project=chromium --project="Mobile Chrome" --reporter=list
)

case "${1:-all}" in
  policy) policy_checks ;;
  backend) policy_checks; backend_checks ;;
  frontend) policy_checks; frontend_checks ;;
  browser) browser_checks ;;
  all) policy_checks; backend_checks; frontend_checks; browser_checks ;;
  *) echo 'usage: bash scripts/verify.sh [policy|backend|frontend|browser|all]' >&2; exit 2 ;;
esac
