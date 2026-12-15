import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MaterialsContent } from '@/app/materials/materials-content';

const { push, usePosts, isAuthenticated } = vi.hoisted(() => ({
  push: vi.fn(),
  usePosts: vi.fn(),
  isAuthenticated: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams('type=IEP&page=2'),
}));
vi.mock('@/components/layout', () => ({ MainLayout: ({ children }: { children: ReactNode }) => children }));
vi.mock('@/features/posts/hooks/use-posts', () => ({ usePosts }));
vi.mock('@/stores/auth-store', () => ({ useIsAuthenticated: isAuthenticated }));

describe('자료실', () => {
  beforeEach(() => {
    isAuthenticated.mockReturnValue(false);
    usePosts.mockReturnValue({
      data: {
        data: [
          {
            id: 'p1',
            title: '수업 계획',
            createdAt: new Date().toISOString(),
            isAnonymous: true,
            author: { nickname: '작성자 이름' },
            attachments: [
              { fileName: '계획.hwpx', downloadCount: 3 },
              { fileName: '표.pdf', downloadCount: 5 },
            ],
          },
        ],
        meta: { totalPages: 3 },
      },
    });
  });

  it('비회원에게 첨부가 있는 자료와 로그인 안내를 표시하고 익명 작성자를 숨긴다', () => {
    render(<MaterialsContent />);
    expect(usePosts).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'CLASS_MATERIAL',
        hasAttachment: true,
        materialType: 'IEP',
        page: 2,
      }),
    );
    expect(screen.getByRole('link', { name: /수업 계획/ })).toHaveAttribute('href', '/posts/p1');
    expect(screen.getByText('파일 2개')).toBeInTheDocument();
    expect(screen.getByText('HWPX')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.queryByText('작성자 이름')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '로그인' })).toHaveAttribute('href', '/login');
    expect(screen.queryByText('자료 올리기')).not.toBeInTheDocument();
  });

  it('로그인하면 수업자료 작성 화면으로 이동할 수 있다', () => {
    isAuthenticated.mockReturnValue(true);
    render(<MaterialsContent />);
    expect(screen.getByRole('link', { name: '자료 올리기' })).toHaveAttribute(
      'href',
      '/posts/new?category=CLASS_MATERIAL',
    );
    expect(screen.queryByRole('link', { name: '로그인' })).not.toBeInTheDocument();
  });

  it('검색과 유형 변경 시 첫 페이지로 돌아가고 페이지 이동 시 유형을 유지한다', async () => {
    const user = userEvent.setup();
    render(<MaterialsContent />);
    await user.click(screen.getByRole('button', { name: '다음' }));
    expect(push).toHaveBeenLastCalledWith('/materials?type=IEP&page=3');
    await user.type(screen.getByRole('searchbox'), '  test  {Enter}');
    expect(push).toHaveBeenLastCalledWith('/materials?type=IEP&q=test');
    await user.click(screen.getByRole('button', { name: '활동지·학습지' }));
    expect(push).toHaveBeenLastCalledWith('/materials?type=WORKSHEET');
  });
});
