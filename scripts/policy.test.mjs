import assert from 'node:assert/strict';
import test from 'node:test';
import { inspect } from './policy.mjs';

test('클래스와 메서드의 가드를 합산하고 선택 인증은 공개로 취급한다', () => {
  const result = inspect(
    'sample.controller.ts',
    `
    @Controller('notes') class Notes {
      @Get() @UseGuards(OptionalJwtAuthGuard) list() {}
      @Patch(':id') @UseGuards(JwtAuthGuard) edit() {}
    }
    @Controller('files') @UseGuards(JwtAuthGuard) class Files {
      @Post() @UseGuards(RolesGuard) @Roles('ADMIN') add() {}
    }
  `,
  );
  assert.deepEqual(result.publicRoutes, ['Notes.list GET /notes']);
  assert.deepEqual(result.errors, []);
});

test('관리자 인증 누락과 메서드의 역할 완화를 거부한다', () => {
  const check = (body) => inspect('backend/src/admin/demo.controller.ts', body).errors;
  assert.ok(check("@Controller('admin') @UseGuards(RolesGuard) @Roles('ADMIN') class Demo {}").length);
  const admin = "@Controller('admin') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.ADMIN)";
  assert.deepEqual(check(admin + ' class Demo { @Get() list() {} }'), []);
  assert.ok(check(admin + " class Demo { @Get() @Roles('USER') list() {} }").length);
});

test('문자열 검증은 실제 데코레이터를 확인한다', () => {
  const result = inspect(
    'note.dto.ts',
    `class Note {
    // @MaxLength(2)
    @IsString() name: string;
    @IsString() @MaxLength(20) text: string;
  }`,
  );
  assert.deepEqual(result.stringsWithoutLimitDecorator, ['note.dto.ts:Note.name']);
});

test('테스트를 수정할 수 있고 skip, only, todo 호출은 차단한다', () => {
  const result = inspect(
    'note.test.tsx',
    `
    test('test.skip()', () => {});
    it.only('focus', () => {});
    describe.skip('skip', () => {});
    test.todo('later');
  `,
  );
  assert.equal(result.errors.length, 3);
});
