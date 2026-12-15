import { cpSync } from 'node:fs';

// Docker 이미지와 같은 위치에 정적 파일을 배치한다.
cpSync('public', '.next/standalone/public', { recursive: true });
cpSync('.next/static', '.next/standalone/.next/static', { recursive: true });
process.env.HOSTNAME = '127.0.0.1';
process.env.PORT = '3131';
await import('../.next/standalone/server.js');
