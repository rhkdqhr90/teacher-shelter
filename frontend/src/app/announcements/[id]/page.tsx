import { ArrowLeft, Calendar, Pin, Megaphone } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MainLayout } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { API_URL } from '@/lib/constants';
import { publicMetadata, textPreview } from '@/lib/seo';

interface Announcement {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  isPublished: boolean;
  createdAt: string;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

async function getAnnouncement(id: string): Promise<Announcement | null> {
  try {
    const response = await fetch(`${API_URL}/announcements/${encodeURIComponent(id)}`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return null;
    }

    const item: Announcement = await response.json();
    return item.isPublished === true ? item : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const announcement = await getAnnouncement(id);

  if (!announcement) {
    return {
      title: '공지사항을 찾을 수 없습니다',
      robots: { index: false },
    };
  }

  return publicMetadata(`/announcements/${announcement.id}`, announcement.title, textPreview(announcement.content));
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default async function AnnouncementDetailPage({ params }: PageProps) {
  const { id } = await params;
  const announcement = await getAnnouncement(id);

  if (!announcement) {
    notFound();
  }

  return (
    <MainLayout showSidebar={false}>
      <div className="mx-auto max-w-4xl">
        {/* 뒤로가기 */}
        <div className="mb-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/announcements" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              공지사항 목록
            </Link>
          </Button>
        </div>

        {/* 공지사항 상세 */}
        <article className="bg-card rounded-lg border p-8">
          {/* 헤더 */}
          <div className="mb-6 border-b pb-6">
            <div className="mb-3 flex items-center gap-2">
              <div className="bg-primary/10 flex h-10 w-10 items-center justify-center rounded-full">
                <Megaphone className="text-primary h-5 w-5" />
              </div>
              {announcement.isPinned && (
                <span className="bg-primary/10 text-primary inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium">
                  <Pin className="h-3 w-3" />
                  고정된 공지
                </span>
              )}
            </div>
            <h1 className="mb-3 text-2xl font-bold">{announcement.title}</h1>
            <div className="text-muted-foreground flex items-center gap-1 text-sm">
              <Calendar className="h-4 w-4" />
              {formatDate(announcement.createdAt)}
            </div>
          </div>

          {/* 본문 */}
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <p className="text-foreground whitespace-pre-wrap">{announcement.content}</p>
          </div>
        </article>

        {/* 목록으로 */}
        <div className="mt-6 text-center">
          <Button variant="outline" asChild>
            <Link href="/announcements">목록으로 돌아가기</Link>
          </Button>
        </div>
      </div>
    </MainLayout>
  );
}
