import { useEffect, useState } from 'react';

export type ImageOrientation = 'portrait' | 'square' | 'landscape';

/** 全局内存缓存：记录已加载图片的自然宽高比 (naturalWidth / naturalHeight) */
const globalAspectCache = new Map<string, number>();

export function classifyAspect(ratio: number | undefined): ImageOrientation {
  if (!ratio || !Number.isFinite(ratio)) return 'landscape';
  if (ratio < 0.88) return 'portrait';
  if (ratio > 1.18) return 'landscape';
  return 'square';
}

export function getCachedAspect(url: string): number | undefined {
  return globalAspectCache.get(url);
}

export function setCachedAspect(url: string, ratio: number): void {
  if (url && Number.isFinite(ratio) && ratio > 0) {
    globalAspectCache.set(url, ratio);
  }
}

/**
 * 异步探测一批图片的真实宽高比，支持实时驱动横竖自适应图集排版（不阻塞渲染）
 */
export function useImageAspectRatios(urls: string[]): Record<string, number> {
  const [ratios, setRatios] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const u of urls) {
      const cached = globalAspectCache.get(u);
      if (cached !== undefined) initial[u] = cached;
    }
    return initial;
  });

  const urlSignature = urls.join('|');

  useEffect(() => {
    let cancelled = false;
    const uniqueUrls = Array.from(new Set(urls.filter(Boolean)));
    const pending = uniqueUrls.filter((u) => !globalAspectCache.has(u));

    // 先同步已有缓存
    setRatios((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const u of uniqueUrls) {
        const cached = globalAspectCache.get(u);
        if (cached !== undefined && next[u] !== cached) {
          next[u] = cached;
          changed = true;
        }
      }
      return changed ? next : prev;
    });

    if (pending.length === 0) return;

    const batchUpdates: Record<string, number> = {};
    let flushTimer: number | null = null;

    const scheduleFlush = () => {
      if (flushTimer !== null) return;
      flushTimer = window.setTimeout(() => {
        flushTimer = null;
        if (cancelled) return;
        const snapshot = { ...batchUpdates };
        setRatios((prev) => ({ ...prev, ...snapshot }));
      }, 60);
    };

    for (const url of pending) {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          const r = img.naturalWidth / img.naturalHeight;
          globalAspectCache.set(url, r);
          batchUpdates[url] = r;
          scheduleFlush();
        }
      };
      img.src = url;
    }

    return () => {
      cancelled = true;
      if (flushTimer !== null) window.clearTimeout(flushTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlSignature]);

  return ratios;
}

/**
 * 将剩余配图按横/竖比例智能拆分为适合画册单页排布的分片（避免竖图硬塞横框或过挤）
 */
export function chunkGalleryByOrientation<T extends { url: string }>(
  images: T[],
  ratios: Record<string, number>,
  format: '16:9' | 'a4',
  mode: 'one-page' | 'all-pages'
): T[][] {
  if (images.length === 0) return [];

  if (mode === 'one-page') {
    // 单页精选配图：若前 3 张全为竖图（16:9下 3 列竖图正好匹配 2:3 黄金比例），最多排 3–4 张
    const slice = images.slice(0, 4);
    if (format === '16:9' && slice.length === 4) {
      const portraitCount = slice.filter(
        (img) => classifyAspect(ratios[img.url]) === 'portrait'
      ).length;
      // 4 张全竖图在 16:9 中排 4 列正好饱满，3 竖 1 横或其他组合排 4 张也均自适应布局
      void portraitCount;
    }
    return [slice];
  }

  // 全量分页模式：按横竖组合智能分块，每页 3~4 张，保证每张图都大气完整
  const chunks: T[][] = [];
  let i = 0;
  while (i < images.length) {
    const remaining = images.length - i;
    if (remaining <= 4) {
      chunks.push(images.slice(i));
      break;
    }
    // 剩余 5 张时拆成 3 + 2，避免最后落单 1 张
    if (remaining === 5) {
      chunks.push(images.slice(i, i + 3));
      chunks.push(images.slice(i + 3));
      break;
    }
    // 剩余 6 张时拆成 3 + 3（尤其适合全竖图或混排，每页 3 张张张舒展）
    if (remaining === 6) {
      chunks.push(images.slice(i, i + 3));
      chunks.push(images.slice(i + 3));
      break;
    }
    // 其他情况：若接下来 3 张都是竖图，16:9 一页 3 竖图极美；否则每页 4 张
    const nextThreePortraits = images
      .slice(i, i + 3)
      .every((img) => classifyAspect(ratios[img.url]) === 'portrait');
    const take = format === '16:9' && nextThreePortraits ? 3 : 4;
    chunks.push(images.slice(i, i + take));
    i += take;
  }

  return chunks;
}
