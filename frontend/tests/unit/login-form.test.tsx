import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoginForm } from '@/features/auth/components/login-form';
import { login } from '@/lib/auth-api';

const { replace, params } = vi.hoisted(() => ({ replace: vi.fn(), params: new URLSearchParams() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => params,
}));
vi.mock('@/lib/auth-api', () => ({ login: vi.fn() }));

const credentials = { email: 'teacher@example.com', password: 'test-password' };

async function fillForm() {
  const user = userEvent.setup();
  render(<LoginForm />);
  await user.type(screen.getByLabelText('email'), credentials.email);
  await user.type(screen.getByLabelText('password'), credentials.password);
  return () => user.click(screen.getByRole('button', { name: 'login' }));
}

describe('로그인', () => {
  it.each([
    [true, '/materials', '/materials'],
    [true, 'https://example.com', '/'],
    [true, '//example.com', '/'],
    [false, '/materials', '/register'],
  ] as const)('인증 여부 %s, 요청 경로 %s일 때 %s로 이동한다', async (isVerified, redirect, expected) => {
    params.set('redirect', redirect);
    vi.mocked(login).mockResolvedValueOnce({
      id: 'teacher',
      nickname: '테스트',
      email: credentials.email,
      role: 'USER',
      isVerified,
    });
    const submit = await fillForm();
    await submit();
    expect(login).toHaveBeenCalledWith(credentials);
    await waitFor(() => expect(replace).toHaveBeenCalledWith(expected));
  });

  it('로그인이 실패하면 오류를 표시하고 다시 제출할 수 있다', async () => {
    vi.mocked(login).mockRejectedValueOnce({ response: { data: { message: '로그인 실패' } } });
    const submit = await fillForm();
    await submit();
    expect(await screen.findByRole('alert')).toHaveTextContent('로그인 실패');
    expect(screen.getByRole('button', { name: 'login' })).toBeEnabled();
    expect(replace).not.toHaveBeenCalled();
  });
});
