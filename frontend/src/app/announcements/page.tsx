import { API_URL } from '@/lib/constants';
import { publicMetadata } from '@/lib/seo';
import { AnnouncementsContent } from './announcements-content';

export const metadata = publicMetadata('/announcements', '공지사항', '교사쉼터 공지사항 및 서비스 업데이트 소식');

interface Announcement {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  isPublished: boolean;
  createdAt: string;
}

async function getAnnouncements(): Promise<Announcement[]> {
  try {
    const response = await fetch(`${API_URL}/announcements`, {
      next: { revalidate: 60 }, // 1분마다 재검증
    });

    if (!response.ok) {
      return [];
    }

    return response.json();
  } catch {
    return [];
  }
}

export default async function AnnouncementsPage() {
  const announcements = await getAnnouncements();

  return <AnnouncementsContent announcements={announcements} />;
}
