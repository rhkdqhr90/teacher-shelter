import assert from 'node:assert/strict';
import test from 'node:test';
import { validate } from './check-production.mjs';

test('API의 HTTP 200만으로 DB 장애를 정상 판정하지 않는다', async () => {
  await validate('API', Response.json({ status: 'ok', database: 'connected' }));
  await assert.rejects(validate('API', Response.json({ status: 'degraded', database: 'disconnected' })));
  await assert.rejects(validate('API', Response.json({ status: 'ok' })));
  await assert.rejects(validate('API', new Response('OK')));
});

test('웹 경로별 제목과 응답 코드를 검사한다', async () => {
  const home = '<title>교사쉼터</title>';
  await validate('홈', new Response(home));
  await validate('자료실', new Response('<title>특수교육 자료실 | 교사쉼터</title>'));
  await assert.rejects(validate('자료실', new Response(home)));
  await assert.rejects(validate('홈', new Response(home, { status: 503 })));
});
