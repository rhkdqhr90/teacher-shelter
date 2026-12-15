#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
installer="${CODEX_HOME:-$HOME/.codex}/skills/.system/skill-installer/scripts/install-skill-from-github.py"

install_missing() {
  local repo="$1" revision="$2" path dest
  shift 2
  local missing=()
  for path in "$@"; do
    dest=".agents/skills/${path##*/}"
    if [[ -f "$dest/SKILL.md" ]]; then
      echo "기존 설치 유지 $dest"
    elif [[ -e "$dest" || -L "$dest" ]]; then
      echo "불완전한 설치 확인 필요 $dest" >&2
      exit 1
    else
      missing+=("$path")
    fi
  done
  if (( ${#missing[@]} )); then
    python3 "$installer" --repo "$repo" --ref "$revision" --dest .agents/skills --path "${missing[@]}"
  fi
}

install_missing openai/skills 49f948faa9258a0c61caceaf225e179651397431 \
  skills/.curated/security-best-practices skills/.curated/gh-fix-ci skills/.curated/playwright
install_missing obra/superpowers 522986dabe61efd8bee711a6ffe30df679cf6195 \
  skills/systematic-debugging skills/test-driven-development skills/verification-before-completion
