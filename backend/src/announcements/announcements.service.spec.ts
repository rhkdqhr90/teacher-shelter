import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { AnnouncementsService } from './announcements.service';

describe('공지사항 공개 범위', () => {
  const announcement = { findUnique: jest.fn(), update: jest.fn() };
  const service = new AnnouncementsService({
    announcement,
  } as unknown as PrismaService);

  it('공개된 공지는 열람할 수 있다', async () => {
    announcement.findUnique.mockResolvedValueOnce({
      id: 'notice',
      isPublished: true,
    });
    await expect(service.findOne('notice')).resolves.toMatchObject({
      id: 'notice',
    });
  });

  it('비공개 공지와 없는 공지는 모두 404로 처리한다', async () => {
    announcement.findUnique
      .mockResolvedValueOnce({ isPublished: false })
      .mockResolvedValueOnce(null);
    await expect(service.findOne('hidden')).rejects.toThrow(NotFoundException);
    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });

  it('관리자 작업은 비공개 공지도 다시 발행할 수 있다', async () => {
    announcement.findUnique.mockResolvedValueOnce({
      id: 'hidden',
      isPublished: false,
    });
    await service.togglePublish('hidden');
    expect(announcement.update).toHaveBeenCalledWith({
      where: { id: 'hidden' },
      data: { isPublished: true },
    });
  });
});
