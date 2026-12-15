import { createHash } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { hashSync } from 'bcrypt';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AdminController } from '../admin/admin.controller';
import { AdminService } from '../admin/admin.service';
import { AuthController } from '../auth/auth.controller';
import { AuthService } from '../auth/auth.service';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { PrismaService } from '../database/prisma.service';
import { InquiriesController } from '../inquiries/inquiries.controller';
import { InquiriesService } from '../inquiries/inquiries.service';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RedisService } from '../redis/redis.service';
import { OrphanCleanupService } from '../uploads/orphan-cleanup.service';
import { UploadsService } from '../uploads/uploads.service';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';

// HTTP 요청부터 DTO, JWT 인증, 서비스까지 실행하고 외부 저장소만 대체한다.
describe('로그인과 게시글 API', () => {
  let app: INestApplication<App>;
  const credentials = {
    email: 'teacher@example.com',
    password: 'test-password',
  };
  const user = {
    id: 'teacher',
    role: 'USER',
    email: credentials.email,
    password: hashSync(credentials.password, 4),
    isBanned: false,
  };
  const post = {
    id: 'p1',
    authorId: user.id,
    category: 'CLASS_MATERIAL',
    content: '본문',
  };
  const download = '/api/posts/p1/attachments/a1';
  const readMaterialFile = jest.fn();
  const getStats = jest.fn();
  const tx = {
    post: { update: jest.fn() },
    postAttachment: { deleteMany: jest.fn(), createMany: jest.fn() },
  };
  const db = {
    inquiry: { findMany: jest.fn(), count: jest.fn() },
    user: { findUnique: jest.fn(), update: jest.fn() },
    tokenBlacklist: { findFirst: jest.fn() },
    refreshToken: { create: jest.fn() },
    post: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
    postAttachment: { findFirst: jest.fn(), update: jest.fn() },
    $transaction: jest.fn((work: (client: typeof tx) => Promise<unknown>) =>
      work(tx),
    ),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [
        AuthController,
        PostsController,
        InquiriesController,
        AdminController,
      ],
      providers: [
        InquiriesService,
        { provide: AdminService, useValue: { getStats } },
        { provide: OrphanCleanupService, useValue: {} },
        AuthService,
        PostsService,
        JwtStrategy,
        JwtService,
        {
          provide: ConfigService,
          useValue: new ConfigService({
            jwt: {
              secret: 'access-test-only',
              refreshSecret: 'refresh-test-only',
            },
            cookie: { httpOnly: true, sameSite: 'lax' },
          }),
        },
        { provide: PrismaService, useValue: db },
        { provide: UploadsService, useValue: { readMaterialFile } },
        { provide: MailService, useValue: {} },
        { provide: RedisService, useValue: {} },
        { provide: NotificationsService, useValue: {} },
        { provide: WINSTON_MODULE_NEST_PROVIDER, useValue: {} },
      ],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.listen(0, '127.0.0.1');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    db.user.findUnique.mockResolvedValue(user);
    db.tokenBlacklist.findFirst.mockResolvedValue(null);
    db.post.findUnique.mockResolvedValue(post);
    tx.post.update.mockResolvedValue(post);
    db.postAttachment.findFirst.mockResolvedValue(null);
  });

  afterAll(async () => {
    await app.close();
  });

  function login() {
    return request(app.getHttpServer())
      .post('/api/auth/login')
      .send(credentials);
  }

  async function bearer() {
    const response = await login().expect(200);
    return 'Bearer ' + response.body.accessToken;
  }

  it('관리 통계는 비회원 401, 일반 회원 403, 관리자 200을 반환한다', async () => {
    const stats = () => request(app.getHttpServer()).get('/api/admin/stats');
    await stats().expect(401);
    await stats()
      .set('Authorization', await bearer())
      .expect(403);
    expect(getStats).not.toHaveBeenCalled();
    db.user.findUnique.mockResolvedValueOnce({ ...user, role: 'ADMIN' });
    getStats.mockResolvedValueOnce({ totalUsers: 2 });
    await stats()
      .set('Authorization', await bearer())
      .expect(200, { totalUsers: 2 });
  });

  it('내 문의 목록과 총 개수는 인증된 사용자로 한정한다', async () => {
    const mine = () => request(app.getHttpServer()).get('/api/inquiries/my');
    await mine().expect(401);
    expect(db.inquiry.findMany).not.toHaveBeenCalled();
    db.inquiry.findMany.mockResolvedValueOnce([]);
    db.inquiry.count.mockResolvedValueOnce(0);
    const response = await mine()
      .query({ userId: 'other' })
      .set('Authorization', await bearer())
      .expect(200);
    const where = { userId: user.id };
    expect(db.inquiry.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );
    expect(db.inquiry.count).toHaveBeenCalledWith({ where });
    expect(response.body.data).toEqual([]);
  });

  it('익명 글의 작성자와 IP 해시는 저장하고 공개 응답에서 제외한다', async () => {
    const before = process.env.IP_HASH_SALT;
    process.env.IP_HASH_SALT = 'local-test-salt-only';
    try {
      db.post.create.mockImplementationOnce(({ data }) => ({
        ...data,
        id: 'p1',
      }));
      const response = await request(app.getHttpServer())
        .post('/api/posts')
        .set('Authorization', await bearer())
        .send({
          title: '고민',
          content: '본문',
          category: 'ANONYMOUS',
          isAnonymous: true,
        })
        .expect(201);
      expect(db.post.create.mock.calls[0][0].data).toMatchObject({
        authorId: null,
        anonymousAuthorId: user.id,
        ipHash: expect.stringMatching(/^[a-f0-9]{64}$/),
      });
      expect(response.body.author).toBeNull();
      for (const key of ['authorId', 'anonymousAuthorId', 'ipHash']) {
        expect(response.body).not.toHaveProperty(key);
      }
    } finally {
      if (before === undefined) delete process.env.IP_HASH_SALT;
      else process.env.IP_HASH_SALT = before;
    }
  });

  it('익명 글은 본인도 수정할 수 없고 작성자만 삭제할 수 있다', async () => {
    const token = await bearer();
    const anonymous = {
      ...post,
      authorId: null,
      isAnonymous: true,
      anonymousAuthorId: user.id,
    };
    db.post.findUnique.mockResolvedValue(anonymous);
    await request(app.getHttpServer())
      .patch('/api/posts/p1')
      .set('Authorization', token)
      .send({ title: '수정' })
      .expect(403);
    const remove = () =>
      request(app.getHttpServer())
        .delete('/api/posts/p1')
        .set('Authorization', token);
    db.post.findUnique.mockResolvedValueOnce({
      ...anonymous,
      anonymousAuthorId: 'other',
    });
    await remove().expect(403);
    expect(db.post.delete).not.toHaveBeenCalled();
    await remove().expect(204);
    expect(db.post.delete).toHaveBeenCalledWith({ where: { id: 'p1' } });
  });

  it('로그인 시 갱신 토큰은 HttpOnly 쿠키로만 전송하고 해시만 저장한다', async () => {
    const response = await login().expect(200);
    expect(response.body).toEqual({ accessToken: expect.any(String) });
    const cookie = response.headers['set-cookie'][0];
    expect(cookie).toMatch(/^refreshToken=.+;.*HttpOnly/);
    const token = cookie.split(';')[0].split('=')[1];
    expect(db.refreshToken.create).toHaveBeenCalledWith({
      data: {
        userId: user.id,
        tokenHash: createHash('sha256').update(token).digest('hex'),
        expiresAt: expect.any(Date),
      },
    });
  });

  it.each(['비밀번호 불일치', '등록되지 않은 회원', '정지된 회원'])(
    '%s 로그인 시 토큰을 발급하지 않는다',
    async (reason) => {
      if (reason === '등록되지 않은 회원')
        db.user.findUnique.mockResolvedValueOnce(null);
      if (reason === '정지된 회원')
        db.user.findUnique.mockResolvedValueOnce({ ...user, isBanned: true });
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send(
          reason === '비밀번호 불일치'
            ? { ...credentials, password: 'incorrect' }
            : credentials,
        )
        .expect(401);
      expect(response.headers['set-cookie']).toBeUndefined();
      expect(db.refreshToken.create).not.toHaveBeenCalled();
      expect(db.user.update).not.toHaveBeenCalled();
    },
  );

  it('비회원의 글 작성과 자료 다운로드를 차단한다', async () => {
    await request(app.getHttpServer())
      .post('/api/posts')
      .send({ title: '제목', content: '본문' })
      .expect(401);
    await request(app.getHttpServer()).get(download).expect(401);
    expect(db.post.create).not.toHaveBeenCalled();
    expect(db.postAttachment.findFirst).not.toHaveBeenCalled();
    expect(readMaterialFile).not.toHaveBeenCalled();
  });

  it('로그인 후 무효화한 토큰으로 파일에 접근할 수 없다', async () => {
    const token = await bearer();
    db.tokenBlacklist.findFirst.mockResolvedValueOnce({ userId: user.id });
    await request(app.getHttpServer())
      .get(download)
      .set('Authorization', token)
      .expect(401);
    expect(readMaterialFile).not.toHaveBeenCalled();
  });

  it('일반 게시글에 로그인한 작성자만 연결하고 첨부파일은 저장하지 않는다', async () => {
    const body = { title: '새 글', content: '본문', category: 'FREE' };
    db.post.create.mockResolvedValueOnce({ ...body, id: 'p2' });
    await request(app.getHttpServer())
      .post('/api/posts')
      .set('Authorization', await bearer())
      .send({ ...body, attachments: [{ fileName: '자료.pdf' }] })
      .expect(201);
    const data = db.post.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ ...body, authorId: user.id });
    expect(data).not.toHaveProperty('attachments');
  });

  it('다른 작성자의 글을 수정하거나 삭제할 수 없다', async () => {
    db.post.findUnique.mockResolvedValue({ ...post, authorId: 'other' });
    const token = await bearer();
    await request(app.getHttpServer())
      .patch('/api/posts/p1')
      .set('Authorization', token)
      .send({ title: '수정' })
      .expect(403);
    await request(app.getHttpServer())
      .delete('/api/posts/p1')
      .set('Authorization', token)
      .expect(403);
    expect(db.$transaction).not.toHaveBeenCalled();
    expect(db.post.delete).not.toHaveBeenCalled();
  });

  it('자료실 목록은 공개 글 중 유형과 첨부 조건을 모두 적용하고 익명 작성자를 숨긴다', async () => {
    db.post.findMany.mockResolvedValueOnce([
      { ...post, isAnonymous: true, anonymousAuthorId: user.id, author: user },
    ]);
    db.post.count.mockResolvedValueOnce(21);
    const response = await request(app.getHttpServer())
      .get('/api/posts')
      .query({
        category: 'CLASS_MATERIAL',
        materialType: 'IEP',
        hasAttachment: true,
        page: 2,
      })
      .expect(200);
    const where = {
      status: 'PUBLISHED',
      category: 'CLASS_MATERIAL',
      materialType: 'IEP',
      attachments: { some: {} },
    };
    expect(db.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where, skip: 20, take: 20 }),
    );
    expect(db.post.count).toHaveBeenCalledWith({ where });
    expect(response.body.meta).toMatchObject({ page: 2, totalPages: 2 });
    expect(response.body.data[0].author).toBeNull();
    expect(response.body.data[0]).not.toHaveProperty('anonymousAuthorId');
    expect(response.body.data[0]).not.toHaveProperty('authorId');
  });

  it('수정 시 첨부 목록 생략은 유지, 빈 배열은 전체 삭제로 구분한다', async () => {
    const token = await bearer();
    const edit = () =>
      request(app.getHttpServer())
        .patch('/api/posts/p1')
        .set('Authorization', token);
    await edit().send({ title: '변경' }).expect(200);
    expect(tx.postAttachment.deleteMany).not.toHaveBeenCalled();
    await edit().send({ attachments: [] }).expect(200);
    expect(tx.postAttachment.deleteMany).toHaveBeenCalledWith({
      where: { postId: 'p1' },
    });
    expect(tx.postAttachment.createMany).not.toHaveBeenCalled();
  });

  it('게시글과 첨부 ID가 일치하지 않으면 파일을 읽거나 횟수를 올리지 않는다', async () => {
    await request(app.getHttpServer())
      .get(download)
      .set('Authorization', await bearer())
      .expect(404);
    expect(db.postAttachment.findFirst).toHaveBeenCalledWith({
      where: { id: 'a1', postId: 'p1' },
    });
    expect(readMaterialFile).not.toHaveBeenCalled();
    expect(db.postAttachment.update).not.toHaveBeenCalled();
  });

  it('로그인한 사용자는 한글 이름으로 파일을 내려받고 횟수는 한 번 증가한다', async () => {
    const fileName = '활동지.pdf';
    const fileUrl = '/uploads/material/test.pdf';
    const file = Buffer.from('test-pdf');
    db.postAttachment.findFirst.mockResolvedValueOnce({
      fileUrl,
      fileName,
      mimeType: 'application/pdf',
    });
    readMaterialFile.mockResolvedValueOnce(file);
    const response = await request(app.getHttpServer())
      .get(download)
      .set('Authorization', await bearer())
      .expect(200)
      .expect('Content-Type', 'application/pdf')
      .expect(
        'Content-Disposition',
        "attachment; filename*=UTF-8''" + encodeURIComponent(fileName),
      );
    expect(response.body).toEqual(file);
    expect(readMaterialFile).toHaveBeenCalledWith(fileUrl);
    expect(db.postAttachment.update).toHaveBeenCalledTimes(1);
    expect(db.postAttachment.update).toHaveBeenCalledWith({
      where: { id: 'a1' },
      data: { downloadCount: { increment: 1 } },
    });
  });
});
