import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { inspect } from './policy.mjs';

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);
const policy = JSON.parse(readFileSync('scripts/policy.json', 'utf8'));
const issues = [];
const suites = { backend: 0, frontend: 0, browser: 0 };
const secrets =
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_[a-zA-Z0-9]{36,}\b|\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}\b/;
for (const file of files) {
  if (file.startsWith('_harness_v1_archive/')) continue;
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (!stat?.isFile()) continue;
  if (/(^|\/)\.env(?:\.|$)/.test(file) && !file.endsWith('.example')) {
    issues.push(file + ' 환경 파일은 Git에서 제외하세요');
    continue;
  }
  if (/\.(?:png|jpe?g|ico|woff2?|webp|gif|pdf|zip|tgz)$/i.test(file)) continue;
  const text = readFileSync(file, 'utf8');
  if (secrets.test(text)) issues.push(file + ' 비밀값 형식 감지 (내용 생략)');
  if (/^backend\/src\/.*\.spec\.ts$/.test(file)) suites.backend++;
  if (/^frontend\/(src|tests\/unit)\/.*\.(test|spec)\.tsx?$/.test(file)) suites.frontend++;
  if (/^frontend\/tests\/e2e\/.*\.spec\.ts$/.test(file)) suites.browser++;
  if (!/^(backend|frontend)\/.*\.(controller|dto|spec|test|e2e-spec)\.tsx?$/.test(file)) continue;
  const result = inspect(file, text);
  issues.push(...result.errors);
  for (const key of ['publicRoutes', 'stringsWithoutLimitDecorator']) {
    for (const id of result[key]) {
      if (!policy[key].includes(id)) issues.push(key + ' 확인 필요 ' + id);
    }
  }
}
for (const [name, count] of Object.entries(suites)) {
  if (!count) issues.push(name + ' 테스트 파일이 없습니다');
}
for (const dir of ['backend', 'frontend']) {
  const { scripts } = JSON.parse(readFileSync(dir + '/package.json', 'utf8'));
  for (const name of ['test', 'test:e2e']) {
    if (/passWithNoTests|\|\|\s*(?:true|exit 0)/.test(scripts[name]))
      issues.push(dir + ' ' + name + ' 실패 무시');
  }
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else console.log('정책 검사 통과. 테스트 파일 수', suites);
