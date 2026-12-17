import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookText,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Repeat2,
  Search,
  Shuffle,
  Smartphone,
  X,
} from 'lucide-react';
import { useBlogArchive } from '@/hooks/use-blog-archive';
import { ROUTES, blogPostUrl } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { BlogPost } from '@/types/blog';

type PostTypeFilter = 'all' | 'original' | 'retweet' | 'with-pics';
type SortMode = 'newest' | 'oldest' | 'popular';

const PAGE_SIZE = 25;
const BLOG_IMAGE_BASE = '/data/blog-images';

interface LightboxState {
  images: string[];
  index: number;
  date: string;
  postUrl: string;
}

function blogImageUrl(file: string) {
  return `${BLOG_IMAGE_BASE}/${file}`;
}

function ImageLightbox({
  state,
  onClose,
  onChangeIndex,
}: {
  state: LightboxState;
  onClose: () => void;
  onChangeIndex: (next: number) => void;
}) {
  const currentFile = state.images[state.index];
  const currentUrl = blogImageUrl(currentFile);
  const total = state.images.length;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft' && total > 1) {
        onChangeIndex((state.index - 1 + total) % total);
      } else if (event.key === 'ArrowRight' && total > 1) {
        onChangeIndex((state.index + 1) % total);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onChangeIndex, state.index, total]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="原图预览"
      onClick={onClose}
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 p-4 backdrop-blur-sm sm:p-6"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 text-xs text-white/90"
      >
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-white/20 px-2.5 py-1 font-medium text-white">
            {state.index + 1} / {total}
          </span>
          <span className="text-white/75">{state.date}</span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={currentUrl}
            download
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-3 py-1.5 font-medium text-white transition hover:bg-white/30"
          >
            <Download className="h-3.5 w-3.5" />
            原图
          </a>
          <a
            href={state.postUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-3 py-1.5 font-medium text-white transition hover:bg-white/30"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            原微博
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭预览"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-white transition hover:bg-white/30"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="relative mx-auto flex min-h-0 flex-1 w-full max-w-5xl items-center justify-center py-4">
        {total > 1 && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onChangeIndex((state.index - 1 + total) % total);
            }}
            aria-label="上一张"
            className="absolute left-0 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <img
          src={currentUrl}
          alt={`配图 ${state.index + 1}`}
          onClick={(event) => event.stopPropagation()}
          className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
        />

        {total > 1 && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onChangeIndex((state.index + 1) % total);
            }}
            aria-label="下一张"
            className="absolute right-0 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}

function PostImageGallery({
  post,
  onOpenLightbox,
  compact = false,
}: {
  post: BlogPost;
  onOpenLightbox: (images: string[], index: number, post: BlogPost) => void;
  compact?: boolean;
}) {
  const images = post.images ?? [];
  const [failedFiles, setFailedFiles] = useState<Record<string, boolean>>({});

  if (images.length === 0) return null;

  const visibleImages = images.filter((file) => !failedFiles[file]);
  if (visibleImages.length === 0) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E]">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <ImageIcon className="h-3.5 w-3.5" />
          原贴附带 {images.length} 张原图（图片目录同步到服务器 /data/blog-images/ 后直接展示）
        </span>
        <a
          href={post.url}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-[#1E40AF] underline underline-offset-2"
        >
          前往微博看图
        </a>
      </div>
    );
  }

  const isSingle = images.length === 1;
  const gridClass =
    images.length === 2 || images.length === 4
      ? 'grid-cols-2 max-w-lg'
      : 'grid-cols-3 max-w-2xl';

  if (isSingle) {
    const file = images[0];
    return (
      <div className="mt-4">
        <button
          type="button"
          onClick={() => onOpenLightbox(images, 0, post)}
          className="group block overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-left focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
        >
          <img
            src={blogImageUrl(file)}
            alt="微博配图"
            loading="lazy"
            decoding="async"
            onError={() => setFailedFiles((prev) => ({ ...prev, [file]: true }))}
            className={cn(
              'w-auto rounded-xl object-cover transition duration-200 group-hover:opacity-95',
              compact ? 'max-h-80 max-w-full sm:max-w-md' : 'max-h-[520px] max-w-full',
            )}
          />
        </button>
      </div>
    );
  }

  return (
    <div className={cn('mt-4 grid gap-2', gridClass)}>
      {images.map((file, idx) => {
        if (failedFiles[file]) return null;
        return (
          <button
            key={file}
            type="button"
            onClick={() => onOpenLightbox(images, idx, post)}
            className="group relative aspect-square overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          >
            <img
              src={blogImageUrl(file)}
              alt={`微博配图 ${idx + 1}`}
              loading="lazy"
              decoding="async"
              onError={() => setFailedFiles((prev) => ({ ...prev, [file]: true }))}
              className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.03]"
            />
          </button>
        );
      })}
    </div>
  );
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatMonthHeading(ym: string) {
  const [y, m] = ym.split('-');
  if (!y || !m) return ym;
  return `${y} 年 ${Number(m)} 月`;
}

function formatDisplayTime(createdAt: string) {
  return createdAt.slice(0, 16);
}

function BearScarfAvatar() {
  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FEF3C7] ring-1 ring-[#FDE68A]">
      <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
        <circle cx="19" cy="18" r="7" fill="#B57B4C" />
        <circle cx="19" cy="18" r="3.5" fill="#E3B387" />
        <circle cx="45" cy="18" r="7" fill="#B57B4C" />
        <circle cx="45" cy="18" r="3.5" fill="#E3B387" />
        <ellipse cx="32" cy="30" rx="18" ry="16" fill="#C48A5A" />
        <ellipse cx="32" cy="34" rx="7.5" ry="5.5" fill="#F3D6B6" />
        <circle cx="25.5" cy="28" r="1.8" fill="#1E293B" />
        <circle cx="38.5" cy="28" r="1.8" fill="#1E293B" />
        <ellipse cx="32" cy="32" rx="2.5" ry="1.8" fill="#3B2518" />
        <path d="M29.5 35.5 Q32 37.8 34.5 35.5" fill="none" stroke="#3B2518" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="15" y="42" width="34" height="8.5" rx="4.2" fill="#F59E0B" />
        <path d="M38 48 H46 L48 59 C48 60.5 46.8 61.5 45.2 61.5 H39.5 C38 61.5 37 60.5 37.2 59 Z" fill="#F59E0B" />
      </svg>
    </div>
  );
}

function RichPostText({
  text,
  highlight,
  onTagClick,
}: {
  text: string;
  highlight: string;
  onTagClick?: (tag: string) => void;
}) {
  const lines = text.split('\n');
  const query = highlight.trim();
  const queryRegex = useMemo(
    () => (query ? new RegExp(`(${escapeRegExp(query)})`, 'gi') : null),
    [query],
  );

  function renderWithHighlight(segment: string, keyPrefix: string) {
    if (!queryRegex) return segment;
    const parts = segment.split(queryRegex);
    return parts.map((part, idx) =>
      idx % 2 === 1 ? (
        <mark
          key={`${keyPrefix}-h-${idx}`}
          className="rounded bg-[#FEF3C7] px-0.5 text-[#92400E]"
        >
          {part}
        </mark>
      ) : (
        <Fragment key={`${keyPrefix}-t-${idx}`}>{part}</Fragment>
      ),
    );
  }

  return (
    <div className="space-y-1.5 whitespace-pre-wrap break-words text-[15px] leading-7 text-[#1E293B]">
      {lines.map((line, lineIdx) => {
        if (!line) {
          return <div key={`empty-${lineIdx}`} className="h-2" />;
        }
        const segments = line.split(/(#[^#\n]{1,30}#)/g);
        return (
          <p key={`line-${lineIdx}`}>
            {segments.map((seg, segIdx) => {
              const tagMatch = seg.match(/^#([^#\n]{1,30})#$/);
              if (tagMatch && onTagClick) {
                const tagName = tagMatch[1].trim();
                return (
                  <button
                    key={`tag-${lineIdx}-${segIdx}`}
                    type="button"
                    onClick={() => onTagClick(tagName)}
                    className="mr-0.5 inline font-medium text-[#1E40AF] underline decoration-[#BFDBFE] underline-offset-2 hover:text-[#1D4ED8]"
                  >
                    {renderWithHighlight(seg, `${lineIdx}-${segIdx}`)}
                  </button>
                );
              }
              return (
                <Fragment key={`seg-${lineIdx}-${segIdx}`}>
                  {renderWithHighlight(seg, `${lineIdx}-${segIdx}`)}
                </Fragment>
              );
            })}
          </p>
        );
      })}
    </div>
  );
}

function PostDetailView({
  post,
  prevPost,
  nextPost,
  onBack,
  onOpenPost,
  onTagClick,
  onOpenLightbox,
}: {
  post: BlogPost;
  prevPost: BlogPost | null;
  nextPost: BlogPost | null;
  onBack: () => void;
  onOpenPost: (id: string) => void;
  onTagClick: (tag: string) => void;
  onOpenLightbox: (images: string[], index: number, target: BlogPost) => void;
}) {
  const [copied, setCopied] = useState(false);

  function handleCopyLink() {
    const shareUrl = `${window.location.origin}${blogPostUrl(post.id)}`;
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] transition hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          返回博客列表
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? '已复制链接' : '复制本篇链接'}
          </button>
          <a
            href={post.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#1E40AF] transition hover:bg-[#EFF6FF]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            在微博查看
          </a>
        </div>
      </div>

      <article className="mt-5 rounded-2xl bg-white p-6 shadow-[0_8px_28px_rgba(15,23,42,0.06)] sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2.5 py-0.5 font-medium',
              post.isRetweet
                ? 'bg-[#F1F5F9] text-[#475569]'
                : 'bg-[#FEF3C7] text-[#92400E]',
            )}
          >
            {post.isRetweet ? '转发记录' : '原创日记'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-[#94A3B8]" />
            {post.createdAt}
          </span>
          {post.source && (
            <span className="inline-flex items-center gap-1">
              <Smartphone className="h-3.5 w-3.5 text-[#94A3B8]" />
              {post.source}
            </span>
          )}
          {post.region && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#94A3B8]" />
              {post.region}
            </span>
          )}
        </div>

        <div className="mt-5">
          {post.text ? (
            <RichPostText text={post.text} highlight="" onTagClick={onTagClick} />
          ) : (
            <p className="text-sm italic text-[#94A3B8]">（无正文文字）</p>
          )}
        </div>

        {post.retweet && (
          <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5">
            {post.retweet.deleted ? (
              <p className="text-sm text-[#94A3B8]">
                原微博已不可见：{post.retweet.text || '此微博已被原作者删除或设为不可见。'}
              </p>
            ) : (
              <>
                <p className="text-xs font-semibold text-[#475569]">
                  转发 {post.retweet.user ? `@${post.retweet.user}` : '原微博'}
                </p>
                <div className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#475569]">
                  {post.retweet.text || '（原微博无文字）'}
                </div>
              </>
            )}
          </div>
        )}

        <PostImageGallery post={post} onOpenLightbox={onOpenLightbox} />

        <div className="mt-6 flex flex-wrap items-center gap-5 border-t border-[#F1F5F9] pt-4 text-xs text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <Heart className="h-3.5 w-3.5 text-[#94A3B8]" />
            赞 {post.likes}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MessageCircle className="h-3.5 w-3.5 text-[#94A3B8]" />
            评论 {post.comments}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Repeat2 className="h-3.5 w-3.5 text-[#94A3B8]" />
            转发 {post.reposts}
          </span>
        </div>
      </article>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {prevPost ? (
          <button
            type="button"
            onClick={() => onOpenPost(prevPost.id)}
            className="flex flex-col items-start rounded-xl bg-white p-4 text-left shadow-[0_4px_16px_rgba(15,23,42,0.04)] transition hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
          >
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF]">
              <ChevronLeft className="h-3.5 w-3.5" />
              上一篇（较新） · {prevPost.createdAt.slice(0, 10)}
            </span>
            <span className="mt-1.5 line-clamp-2 text-sm text-[#334155]">
              {prevPost.text || '（转发微博）'}
            </span>
          </button>
        ) : (
          <div />
        )}

        {nextPost ? (
          <button
            type="button"
            onClick={() => onOpenPost(nextPost.id)}
            className="flex flex-col items-end rounded-xl bg-white p-4 text-right shadow-[0_4px_16px_rgba(15,23,42,0.04)] transition hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
          >
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF]">
              下一篇（较早） · {nextPost.createdAt.slice(0, 10)}
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
            <span className="mt-1.5 line-clamp-2 text-sm text-[#334155]">
              {nextPost.text || '（转发微博）'}
            </span>
          </button>
        ) : (
          <div />
        )}
      </div>
    </main>
  );
}

export function BlogArchive({
  active,
  postId,
  navigate,
}: {
  active: boolean;
  postId: string | null;
  navigate: (to: string) => void;
}) {
  const { data, loading, error } = useBlogArchive(active);
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<PostTypeFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [page, setPage] = useState<number>(1);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const listTopRef = useRef<HTMLDivElement | null>(null);

  function openLightbox(images: string[], index: number, targetPost: BlogPost) {
    setLightbox({
      images,
      index,
      date: formatDisplayTime(targetPost.createdAt),
      postUrl: targetPost.url,
    });
  }

  const posts = useMemo(() => data?.posts ?? [], [data]);
  const meta = data?.meta ?? null;

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      for (const tag of post.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const repeated = sorted.filter(([, count]) => count >= 2);
    return (repeated.length > 0 ? repeated : sorted).slice(0, 8);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = posts.filter((post) => {
      if (selectedYear !== 'all' && post.year !== selectedYear) return false;
      if (typeFilter === 'original' && post.isRetweet) return false;
      if (typeFilter === 'retweet' && !post.isRetweet) return false;
      if (typeFilter === 'with-pics' && post.picCount === 0) return false;
      if (selectedTag && !post.tags.includes(selectedTag)) return false;
      if (q) {
        const haystack = [
          post.text,
          post.createdAt,
          post.source,
          post.region ?? '',
          post.retweet?.user ?? '',
          post.retweet?.text ?? '',
        ]
          .join('\n')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === 'oldest') {
      return [...list].reverse();
    }
    if (sortMode === 'popular') {
      return [...list].sort(
        (a, b) =>
          b.likes * 2 + b.comments + b.reposts - (a.likes * 2 + a.comments + a.reposts),
      );
    }
    return list;
  }, [posts, selectedYear, typeFilter, sortMode, searchQuery, selectedTag]);

  function updateYear(next: string) {
    setSelectedYear(next);
    setPage(1);
  }

  function updateType(next: PostTypeFilter) {
    setTypeFilter(next);
    setPage(1);
  }

  function updateSort(next: SortMode) {
    setSortMode(next);
    setPage(1);
  }

  function updateSearch(next: string) {
    setSearchQuery(next);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedPosts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredPosts.slice(start, start + PAGE_SIZE);
  }, [filteredPosts, safePage]);

  const groupedByMonth = useMemo(() => {
    if (sortMode === 'popular') {
      return [{ month: '按互动热度排序', items: pagedPosts }];
    }
    const groups: Array<{ month: string; items: BlogPost[] }> = [];
    for (const post of pagedPosts) {
      const label = formatMonthHeading(post.month);
      const last = groups[groups.length - 1];
      if (last && last.month === label) {
        last.items.push(post);
      } else {
        groups.push({ month: label, items: [post] });
      }
    }
    return groups;
  }, [pagedPosts, sortMode]);

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleSelectTag(tag: string) {
    setSelectedTag((prev) => (prev === tag ? null : tag));
    setPage(1);
    if (postId) {
      navigate(ROUTES.blog);
    }
  }

  function handleRandomPost() {
    const pool = filteredPosts.length > 0 ? filteredPosts : posts;
    if (pool.length === 0) return;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    navigate(blogPostUrl(picked.id));
  }

  function handleResetFilters() {
    setSelectedYear('all');
    setTypeFilter('all');
    setSortMode('newest');
    setSearchQuery('');
    setSelectedTag(null);
    setPage(1);
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl bg-white p-8 text-center shadow-[0_8px_28px_rgba(15,23,42,0.06)]">
          <BookText className="mx-auto h-8 w-8 animate-pulse text-[#1E40AF]" />
          <p className="mt-3 text-sm font-medium text-[#0F172A]">正在加载 1,031 篇微博博客存档…</p>
          <p className="mt-1 text-xs text-[#94A3B8]">首次进入按需加载离线归档数据</p>
        </div>
      </main>
    );
  }

  if (error || !meta) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl bg-white p-8 text-center shadow-[0_8px_28px_rgba(15,23,42,0.06)]">
          <p className="text-sm font-medium text-[#B45309]">{error || '未能加载博客归档数据'}</p>
        </div>
      </main>
    );
  }

  if (postId) {
    const index = posts.findIndex((p) => p.id === postId);
    const target = index >= 0 ? posts[index] : null;
    if (!target) {
      return (
        <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <button
            type="button"
            onClick={() => navigate(ROUTES.blog)}
            className="inline-flex items-center gap-1.5 text-sm text-[#64748B] hover:text-[#0F172A]"
          >
            <ArrowLeft className="h-4 w-4" />
            返回博客列表
          </button>
          <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-[0_8px_28px_rgba(15,23,42,0.06)]">
            <p className="text-sm text-[#64748B]">没有找到编号为 {postId} 的归档贴文。</p>
          </div>
        </main>
      );
    }
    return (
      <>
        <PostDetailView
          post={target}
          prevPost={index > 0 ? posts[index - 1] : null}
          nextPost={index < posts.length - 1 ? posts[index + 1] : null}
          onBack={() => navigate(ROUTES.blog)}
          onOpenPost={(id) => navigate(blogPostUrl(id))}
          onTagClick={handleSelectTag}
          onOpenLightbox={openLightbox}
        />
        {lightbox && (
          <ImageLightbox
            state={lightbox}
            onClose={() => setLightbox(null)}
            onChangeIndex={(nextIdx) =>
              setLightbox((prev) => (prev ? { ...prev, index: nextIdx } : null))
            }
          />
        )}
      </>
    );
  }

  const maxYearCount = Math.max(...meta.years.map((y) => y.total), 1);
  const hasActiveFilters =
    selectedYear !== 'all' ||
    typeFilter !== 'all' ||
    searchQuery.trim() !== '' ||
    selectedTag !== null ||
    sortMode !== 'newest';

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Author header banner */}
      <section className="rounded-2xl bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.06)] sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <BearScarfAvatar />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
                  {meta.author}
                </h1>
                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-medium text-[#92400E]">
                  微博图文存档
                </span>
              </div>
              <p className="mt-1 text-sm text-[#64748B]">
                {meta.bio} · {meta.location}
              </p>
              <p className="mt-1.5 text-xs text-[#94A3B8]">
                时间跨度 {meta.dateRange.oldest.slice(0, 10)} 至 {meta.dateRange.newest.slice(0, 10)} ·
                共收录 {meta.fetchedCount.toLocaleString()} 篇可见贴文（原创 {meta.originalCount} · 转发 {meta.retweetCount} · 含 {meta.totalPics.toLocaleString()} 张原创配图）
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRandomPost}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E40AF] px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#1D4ED8]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              随机漫步
            </button>
            <a
              href={meta.profileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              微博主页
            </a>
          </div>
        </div>

        {/* Year timeline strip */}
        <div className="mt-5 border-t border-[#F1F5F9] pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateYear('all')}
              className={cn(
                'rounded-lg px-2.5 py-1.5 text-xs font-medium transition',
                selectedYear === 'all'
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
              )}
            >
              全部 ({meta.fetchedCount})
            </button>
            {meta.years.map((item) => {
              const isSelected = selectedYear === item.year;
              const ratio = Math.max(12, Math.round((item.total / maxYearCount) * 100));
              return (
                <button
                  key={item.year}
                  type="button"
                  onClick={() => updateYear(isSelected ? 'all' : item.year)}
                  className={cn(
                    'group relative overflow-hidden rounded-lg px-2.5 py-1.5 text-xs font-medium transition',
                    isSelected
                      ? 'bg-[#1E40AF] text-white'
                      : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#EFF6FF] hover:text-[#1E40AF]',
                  )}
                  title={`${item.year} 年：共 ${item.total} 篇（原创 ${item.original} / 转发 ${item.retweet}）`}
                >
                  <span className="relative z-10">
                    {item.year}
                    <span className={cn('ml-1 text-[11px]', isSelected ? 'text-[#BFDBFE]' : 'text-[#94A3B8]')}>
                      {item.total}
                    </span>
                  </span>
                  {!isSelected && (
                    <span
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-[#F59E0B]/50"
                      style={{ width: `${ratio}%` }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Search & filter bar */}
      <div ref={listTopRef} className="mt-5 rounded-2xl bg-white p-4 shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => updateSearch(event.target.value)}
              placeholder="搜索正文、#话题#、转发原作者、日期（如 2014-04）…"
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-9 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#3B82F6] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => updateSearch('')}
                aria-label="清空搜索"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#94A3B8] hover:text-[#475569]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-[#F1F5F9] p-1 text-xs">
              {(
                [
                  ['all', '全部'],
                  ['original', '仅原创'],
                  ['retweet', '仅转发'],
                  ['with-pics', '有配图'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => updateType(value)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 font-medium transition',
                    typeFilter === value
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#64748B] hover:text-[#0F172A]',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              value={sortMode}
              onChange={(event) => updateSort(event.target.value as SortMode)}
              aria-label="排序方式"
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] focus:border-[#3B82F6] focus:outline-none"
            >
              <option value="newest">最新优先</option>
              <option value="oldest">最早优先（从 2011 顺读）</option>
              <option value="popular">互动最多</option>
            </select>
          </div>
        </div>

        {/* Popular hashtags & active filter summary */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#94A3B8]">常见话题：</span>
            {topTags.slice(0, 6).map(([tag, count]) => {
              const activeTag = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleSelectTag(tag)}
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs transition',
                    activeTag
                      ? 'bg-[#1E40AF] text-white'
                      : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#EFF6FF] hover:text-[#1E40AF]',
                  )}
                >
                  #{tag}# ({count})
                </button>
              );
            })}
            {selectedTag && !topTags.slice(0, 6).some(([tag]) => tag === selectedTag) && (
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className="inline-flex items-center gap-1 rounded-full bg-[#1E40AF] px-2.5 py-0.5 text-xs text-white"
              >
                #{selectedTag}#
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <span>
              当前匹配 <strong className="font-semibold text-[#0F172A]">{filteredPosts.length}</strong> 篇
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="font-medium text-[#1E40AF] hover:underline"
              >
                重置筛选
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Posts stream */}
      {filteredPosts.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-white p-12 text-center shadow-[0_8px_28px_rgba(15,23,42,0.06)]">
          <p className="text-sm font-medium text-[#475569]">没有符合当前条件的贴文</p>
          <p className="mt-1 text-xs text-[#94A3B8]">试试更换关键词或清除年份与类型筛选</p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 rounded-lg bg-[#EFF6FF] px-4 py-2 text-xs font-medium text-[#1E40AF] hover:bg-[#DBEAFE]"
          >
            查看全部贴文
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {groupedByMonth.map((group) => (
            <section key={group.month} className="space-y-4">
              <div className="flex items-center gap-3">
                <h2 className="text-sm font-semibold tracking-tight text-[#475569]">
                  {group.month}
                </h2>
                <div className="h-px flex-1 bg-[#E2E8F0]" />
              </div>

              <div className="space-y-4">
                {group.items.map((post) => (
                  <article
                    key={post.id}
                    className="rounded-2xl bg-white p-5 shadow-[0_6px_22px_rgba(15,23,42,0.05)] transition hover:shadow-[0_10px_28px_rgba(15,23,42,0.08)] sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 font-medium',
                            post.isRetweet
                              ? 'bg-[#F1F5F9] text-[#475569]'
                              : 'bg-[#FEF3C7] text-[#92400E]',
                          )}
                        >
                          {post.isRetweet ? '转发' : '原创'}
                        </span>
                        <time dateTime={post.createdAt} className="font-medium text-[#334155]">
                          {formatDisplayTime(post.createdAt)}
                        </time>
                        {post.source && <span className="text-[#94A3B8]">来自 {post.source}</span>}
                        {post.region && <span className="text-[#94A3B8]">· {post.region}</span>}
                      </div>

                      <div className="flex items-center gap-3">
                        <a
                          href={blogPostUrl(post.id)}
                          onClick={(event) => {
                            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                            event.preventDefault();
                            navigate(blogPostUrl(post.id));
                          }}
                          className="inline-flex items-center gap-1 font-medium text-[#1E40AF] hover:underline"
                        >
                          详情
                          <ArrowRight className="h-3 w-3" />
                        </a>
                      </div>
                    </div>

                    <div className="mt-3">
                      {post.text ? (
                        <RichPostText
                          text={post.text}
                          highlight={searchQuery}
                          onTagClick={handleSelectTag}
                        />
                      ) : (
                        <p className="text-sm italic text-[#94A3B8]">（无正文文字）</p>
                      )}
                    </div>

                    {post.retweet && (
                      <div className="mt-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:p-4">
                        {post.retweet.deleted ? (
                          <p className="text-xs leading-relaxed text-[#94A3B8]">
                            原微博已不可见：{post.retweet.text || '此微博已被原作者删除或设为不可见。'}
                          </p>
                        ) : (
                          <>
                            <p className="text-xs font-semibold text-[#475569]">
                              转发 {post.retweet.user ? `@${post.retweet.user}` : '原微博'}
                            </p>
                            <div className="mt-1.5 text-sm leading-6 text-[#475569]">
                              <RichPostText
                                text={post.retweet.text || '（原微博无文字）'}
                                highlight={searchQuery}
                              />
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    <PostImageGallery post={post} onOpenLightbox={openLightbox} compact />

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3 text-xs text-[#94A3B8]">
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5" />
                          {post.likes}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="h-3.5 w-3.5" />
                          {post.comments}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Repeat2 className="h-3.5 w-3.5" />
                          {post.reposts}
                        </span>
                        {post.picCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-[#B45309]">
                            <ImageIcon className="h-3.5 w-3.5" />
                            原贴含 {post.picCount} 图
                          </span>
                        )}
                      </div>

                      <a
                        href={post.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#64748B] transition hover:text-[#1E40AF]"
                      >
                        微博原贴
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="博客分页"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]"
            >
              <span className="text-xs text-[#64748B]">
                第 {safePage} / {totalPages} 页 · 显示第 {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredPosts.length)} 篇（共 {filteredPosts.length} 篇）
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => handlePageChange(safePage - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  上一页
                </button>
                <select
                  value={safePage}
                  onChange={(event) => handlePageChange(Number(event.target.value))}
                  aria-label="跳转到指定页"
                  className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#334155]"
                >
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                    <option key={num} value={num}>
                      第 {num} 页
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => handlePageChange(safePage + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  下一页
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </nav>
          )}
        </div>
      )}

      <footer className="mt-10 pb-4 text-center text-xs text-[#94A3B8]">
        数据归档自新浪微博「{meta.author}」公开贴文 · 采集于 {meta.fetchedAt} (UTC+8)
      </footer>

      {lightbox && (
        <ImageLightbox
          state={lightbox}
          onClose={() => setLightbox(null)}
          onChangeIndex={(nextIdx) =>
            setLightbox((prev) => (prev ? { ...prev, index: nextIdx } : null))
          }
        />
      )}
    </main>
  );
}
