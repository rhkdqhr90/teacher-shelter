'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Download, FileText, Plus, Search } from 'lucide-react';
import { MainLayout } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePosts } from '@/features/posts/hooks/use-posts';
import { useIsAuthenticated } from '@/stores/auth-store';
import { formatTimeAgo } from '@/lib/utils';
import {
  PostCategory,
  MaterialType,
  MATERIAL_TYPE_LABELS,
  type Post,
} from '@/features/posts/types';

const PAGE_SIZE = 20;
const MATERIAL_TYPES = Object.entries(MATERIAL_TYPE_LABELS) as [MaterialType, string][];

function fileExt(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx + 1).toUpperCase() : 'FILE';
}

function MaterialCard({ post }: { post: Post }) {
  const attachments = post.attachments ?? [];
  const exts = Array.from(new Set(attachments.map((a) => fileExt(a.fileName))));
  const downloads = attachments.reduce((sum, a) => sum + a.downloadCount, 0);

  return (
    <li>
      <Link
        href={`/posts/${post.id}`}
        className="block rounded-lg border border-border p-4 hover:bg-muted/40 transition-colors"
      >
        <div className="flex items-start gap-3">
          <FileText className="h-5 w-5 mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0 flex-1">
            <h2 className="font-medium text-foreground truncate">{post.title}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              {post.materialType && (
                <span className="rounded-full bg-primary/10 text-primary px-2 py-0.5">
                  {MATERIAL_TYPE_LABELS[post.materialType]}
                </span>
              )}
              {exts.map((ext) => (
                <span key={ext} className="rounded bg-muted px-1.5 py-0.5 font-medium">
                  {ext}
                </span>
              ))}
              <span>파일 {attachments.length}개</span>
              <span className="inline-flex items-center gap-0.5">
                <Download className="h-3 w-3" aria-hidden />
                {downloads.toLocaleString()}
              </span>
              <span>·</span>
              <span>{post.isAnonymous ? '익명' : post.author?.nickname || '탈퇴한 사용자'}</span>
              <span>·</span>
              <span>{formatTimeAgo(post.createdAt)}</span>
            </div>
          </div>
        </div>
      </Link>
    </li>
  );
}

export function MaterialsContent({ children }: { children?: React.ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isAuthenticated = useIsAuthenticated();

  const materialType = searchParams.get('type') as MaterialType | null;
  const search = searchParams.get('q') ?? '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(search);

  const { data, isLoading, error } = usePosts({
    category: PostCategory.CLASS_MATERIAL,
    hasAttachment: true,
    materialType: materialType || undefined,
    search: search || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const updateParams = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    // 필터/검색이 바뀌면 첫 페이지로
    if (!('page' in changes)) params.delete('page');
    const qs = params.toString();
    router.push(qs ? `/materials?${qs}` : '/materials');
  };

  const posts = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto">
        {children}

        {!isAuthenticated && (
          <div className="mb-4 rounded-lg bg-muted/50 border border-border px-4 py-3 text-sm text-muted-foreground">
            자료 목록은 누구나 볼 수 있어요. 파일 다운로드는{' '}
            <Link href="/login" className="text-primary underline underline-offset-2">
              로그인
            </Link>
            후 이용할 수 있습니다.
          </div>
        )}

        {/* 검색 */}
        <form
          role="search"
          className="mb-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            updateParams({ q: searchInput.trim() || null });
          }}
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              maxLength={100}
              placeholder="예: 개별화교육계획 서식, 사회성 활동지"
              aria-label="자료 검색"
              className="w-full h-10 rounded-md border border-border bg-background pl-9 pr-3 text-sm"
            />
          </div>
          <Button type="submit">검색</Button>
          {isAuthenticated && (
            <Button asChild variant="outline">
              <Link href="/posts/new?category=CLASS_MATERIAL">
                <Plus className="h-4 w-4 mr-1" />
                자료 올리기
              </Link>
            </Button>
          )}
        </form>

        {/* 자료 유형 필터 */}
        <div className="mb-5 flex flex-wrap gap-1.5" role="group" aria-label="자료 유형">
          <button
            onClick={() => updateParams({ type: null })}
            className={`px-3 py-1.5 text-sm rounded-full transition-colors ${
              !materialType
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            전체
          </button>
          {MATERIAL_TYPES.map(([value, label]) => (
            <button
              key={value}
              onClick={() => updateParams({ type: value })}
              className={`px-3 py-1.5 text-sm rounded-full transition-colors ${
                materialType === value
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 목록 */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        ) : error ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            자료를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
          </p>
        ) : posts.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            <p>{search || materialType ? '조건에 맞는 자료가 없어요.' : '아직 등록된 자료가 없어요.'}</p>
            {isAuthenticated && (
              <p className="mt-1">직접 만든 서식이나 활동지를 가장 먼저 공유해 보세요.</p>
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {posts.map((post) => (
              <MaterialCard key={post.id} post={post} />
            ))}
          </ul>
        )}

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <nav className="mt-6 flex items-center justify-center gap-3" aria-label="페이지">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => updateParams({ page: String(page - 1) })}
            >
              이전
            </Button>
            <span className="text-sm text-muted-foreground">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => updateParams({ page: String(page + 1) })}
            >
              다음
            </Button>
          </nav>
        )}
      </div>
    </MainLayout>
  );
}
