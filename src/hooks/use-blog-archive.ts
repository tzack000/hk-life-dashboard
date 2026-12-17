import { useEffect, useState } from 'react';
import type { BlogArchivePayload } from '@/types/blog';

let cachedArchive: BlogArchivePayload | null = null;
let inflight: Promise<BlogArchivePayload> | null = null;

function loadArchive(): Promise<BlogArchivePayload> {
  if (cachedArchive) return Promise.resolve(cachedArchive);
  if (!inflight) {
    inflight = import('@/data/weibo-blog-data.json').then((mod) => {
      const data = mod.default as BlogArchivePayload;
      cachedArchive = data;
      return data;
    });
  }
  return inflight;
}

export function useBlogArchive(enabled: boolean) {
  const [data, setData] = useState<BlogArchivePayload | null>(cachedArchive);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!enabled || cachedArchive) return;
    let cancelled = false;
    loadArchive()
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '读取微博博客存档失败');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return {
    data,
    loading: enabled && !data && !error,
    error,
  };
}
