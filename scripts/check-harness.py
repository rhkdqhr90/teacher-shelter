"""교사쉼터의 두 도구가 같은 지침과 스킬을 사용하는지 확인한다."""
import re
import tomllib
from pathlib import Path

import yaml

root = Path(__file__).resolve().parents[1]
errors = []


def check(ok, message):
    if not ok:
        errors.append(message)


def frontmatter(path):
    start, header, body = path.read_text(encoding="utf-8").split("---", 2)
    check(not start and body.strip(), f"{path} 본문 확인 필요")
    return yaml.safe_load(header)


instructions = (root / "AGENTS.md").read_text(encoding="utf-8")
check("@AGENTS.md" in (root / "CLAUDE.md").read_text().splitlines(), "공통 지침 연결 누락")
skills = set(re.findall(r"\bteacher-[a-z]+\b", instructions))
source = root / ".agents/skills"
check(bool(skills) and skills == {p.name for p in source.glob("teacher-*")}, "전용 스킬과 AGENTS.md 목록 불일치")
for name in sorted(skills):
    folder = source / name
    meta = frontmatter(folder / "SKILL.md")
    check(meta["name"] == name and meta["description"].strip(), f"{name} 스킬 정보 누락")
    ui = yaml.safe_load((folder / "agents/openai.yaml").read_text())["interface"]
    check(ui["display_name"] and 25 <= len(ui["short_description"]) <= 64, f"{name} 표시 설명 확인 필요")
    check((root / ".claude/skills" / name).resolve() == folder, f"{name} Claude 링크 확인 필요")

roles = ["teacher-reviewer", "teacher-test-writer", "teacher-verifier"]
for name in roles:
    codex = tomllib.loads((root / ".codex/agents" / (name + ".toml")).read_text())
    claude_path = root / ".claude/agents" / (name + ".md")
    claude = frontmatter(claude_path)
    check(codex["name"] == claude["name"] == name, f"{name} 역할 이름 불일치")
    check(codex["description"] == claude["description"], f"{name} 역할 설명 불일치")
    check(codex["developer_instructions"].strip() == claude_path.read_text().split("---", 2)[2].strip(),
          f"{name} 역할 지침 불일치")

for doc in ["AGENTS.md", "docs/ARCHITECTURE.md", "docs/SPEC.md", "docs/SECURITY.md",
            "docs/DEVELOPMENT.md", "docs/KNOWN_ISSUES.md", ".claude/README.md",
            "DEPLOYMENT.md", "docs/CICD_ARCHITECTURE.md"]:
    path = root / doc
    for href in re.findall(r"\]\(([^)]+)\)", path.read_text()):
        if not href.startswith(("https://", "http://", "#")):
            check((path.parent / href.split("#")[0]).exists(), f"{doc} 링크 누락 {href}")
if errors:
    raise SystemExit("\n".join(errors))
print(f"공통 문서, 전용 스킬 {len(skills)}개와 역할 {len(roles)}개 연결 확인")
