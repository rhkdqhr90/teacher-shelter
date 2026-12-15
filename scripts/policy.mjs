import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

// 각 CI 작업이 설치한 프로젝트의 TypeScript를 사용한다.
const require = createRequire(import.meta.url);
const ts = require(
  require.resolve('typescript', {
    paths: ['../backend', '../frontend'].map((dir) =>
      fileURLToPath(new URL(dir + '/', import.meta.url)),
    ),
  }),
);

function decorators(node, name) {
  return (ts.getDecorators(node) ?? [])
    .map((d) => d.expression)
    .filter((d) => ts.isCallExpression(d) && d.expression.getText() === name);
}

function args(node, name) {
  return decorators(node, name).flatMap((d) => d.arguments.map((a) => a.getText()));
}

export function inspect(file, text) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const result = { publicRoutes: [], stringsWithoutLimitDecorator: [], errors: [] };
  const fail = (node, message) => {
    const { line } = source.getLineAndCharacterOfPosition(node.getStart());
    result.errors.push(file + ':' + (line + 1) + ' ' + message);
  };
  if (source.parseDiagnostics.length) result.errors.push(file + ' 구문 오류');

  if (/\.(spec|test|e2e-spec)\.tsx?$/.test(file)) {
    function visit(node) {
      if (ts.isCallExpression(node)) {
        const call = node.expression.getText().replace(/\s/g, '');
        if (
          /^(?:fit|xit|fdescribe|xdescribe|xtest)$|^(?:it|test|describe)(?:\.\w+)*\.(?:skip|only|todo|fixme)$/.test(
            call,
          )
        ) {
          fail(node, '비활성 또는 단독 테스트 ' + call);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
    return result;
  }

  for (const type of source.statements.filter(ts.isClassDeclaration)) {
    const admin =
      file.startsWith('backend/src/admin/') ||
      args(type, 'Controller').some((a) => /^['"]\/?admin(?:\/|['"])/.test(a));
    const classGuards = args(type, 'UseGuards');
    const classRoles = args(type, 'Roles');
    const adminOnly = (roles) =>
      roles.length === 1 && ['UserRole.ADMIN', "'ADMIN'", '"ADMIN"'].includes(roles[0]);
    if (
      admin &&
      decorators(type, 'Controller').length &&
      !(
        classGuards.includes('JwtAuthGuard') &&
        classGuards.includes('RolesGuard') &&
        adminOnly(classRoles)
      )
    ) {
      fail(type, '관리자 컨트롤러에 JwtAuthGuard, RolesGuard, ADMIN이 필요합니다');
    }
    for (const member of type.members) {
      if (
        ts.isPropertyDeclaration(member) &&
        decorators(member, 'IsString').length &&
        !['MaxLength', 'Length', 'IsIn', 'IsEnum', 'IsUUID'].some(
          (name) => decorators(member, name).length,
        )
      ) {
        result.stringsWithoutLimitDecorator.push(
          file + ':' + type.name?.text + '.' + member.name.getText(),
        );
      }
      if (!ts.isMethodDeclaration(member)) continue;
      for (const verb of ['Get', 'Post', 'Delete', 'Patch', 'Put', 'Head', 'Options', 'All']) {
        for (const route of decorators(member, verb)) {
          const guards = [...classGuards, ...args(member, 'UseGuards')];
          const roles = decorators(member, 'Roles').length ? args(member, 'Roles') : classRoles;
          if (admin && !adminOnly(roles)) fail(member, '관리자 권한 재정의');
          if (roles.length && !(guards.includes('JwtAuthGuard') && guards.includes('RolesGuard'))) {
            fail(member, '역할 검사에 인증 및 권한 가드 필요');
          }
          if (
            !guards.some(
              (g) =>
                ['JwtAuthGuard', 'RefreshAuthGuard'].includes(g) ||
                /^AuthGuard\(['"](?:google|kakao|naver)['"]\)$/.test(g),
            )
          ) {
            const prefix = args(type, 'Controller')[0] ?? '';
            const path = route.arguments[0]?.getText() ?? '';
            result.publicRoutes.push(
              [
                type.name?.text + '.' + member.name.getText(),
                verb.toUpperCase(),
                '/' +
                  [prefix, path]
                    .filter(Boolean)
                    .map((s) => s.replace(/^['"]|['"]$/g, ''))
                    .join('/'),
              ].join(' '),
            );
          }
        }
      }
    }
  }
  return result;
}
