import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import PrivacyAdminPage from '@/app/admin/privacy/page';

it('관리자는 처리방침을 볼 수 있고 미연동 작업은 성공으로 표시되지 않는다', async () => {
  const user = userEvent.setup();
  render(<PrivacyAdminPage />);
  expect(screen.getByRole('link', { name: '개인정보 처리방침 보기' })).toHaveAttribute('href', '/privacy');
  for (const name of ['데이터 내보내기', '데이터 정리 실행']) {
    const button = screen.getByRole('button', { name });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText(/시작되었습니다/)).not.toBeInTheDocument();
  }
});
