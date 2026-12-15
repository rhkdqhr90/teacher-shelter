import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const checks = [
  ['API', 'https://api.teacherlounge.co.kr/api/health'],
  ['홈', 'https://www.teacherlounge.co.kr/'],
  ['자료실', 'https://www.teacherlounge.co.kr/materials'],
];

export async function validate(name, response) {
  if (response.status !== 200) throw new Error('HTTP ' + response.status);
  if (name === 'API') {
    const body = await response.json();
    if (body.status !== 'ok' || body.database !== 'connected') {
      throw new Error('API 또는 DB 연결 비정상');
    }
    return;
  }
  const title = (await response.text()).match(/<title[^>]*>(.*?)<\/title>/is)?.[1];
  if (!title?.includes(name === '홈' ? '교사쉼터' : '특수교육 자료실')) {
    throw new Error('페이지 제목 불일치');
  }
}

async function check([name, url]) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(12000),
        redirect: 'error',
        cache: 'no-store',
      });
      await validate(name, response);
      console.log(name + ' 정상');
      return;
    } catch (err) {
      console.error(name, attempt + '/3', err.message);
      if (attempt === 3) process.exitCode = 1;
      else await delay(10000);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2];
  if (mode && mode !== '--api') throw new Error('사용법: node scripts/check-production.mjs [--api]');
  await Promise.all((mode ? checks.slice(0, 1) : checks).map(check));
}
