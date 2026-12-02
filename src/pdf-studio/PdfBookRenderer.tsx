import React, { useCallback, useMemo, useState } from 'react';
import {
  BookPageDescriptor,
  IndexEntryItem,
  PdfEdition,
  PdfPageFormat,
  UnifiedPortfolioProject,
  UnifiedProjectImage,
} from './types';
import { SITE_ABOUT_SNAPSHOT } from './usePortfolioData';
import { QrCodeSvg } from './QrCodeSvg';
import { CjkText } from '../components/CjkText';
import { classifyAspect, getCachedAspect, setCachedAspect } from './imageAspect';

export const PAGE_DIMENSIONS: Record<
  PdfPageFormat,
  { widthMm: number; heightMm: number; widthPx: number; heightPx: number; label: string }
> = {
  '16:9': {
    widthMm: 297,
    heightMm: 167,
    widthPx: 1122,
    heightPx: 631,
    label: '16:9 屏阅版 (297×167mm)',
  },
  a4: {
    widthMm: 210,
    heightMm: 297,
    widthPx: 794,
    heightPx: 1123,
    label: 'A4 竖版画册 (210×297mm)',
  },
};

interface PdfBookRendererProps {
  edition: PdfEdition;
  pages: BookPageDescriptor[];
  indexGroups: IndexEntryItem[];
  catalogMap: Map<string, UnifiedPortfolioProject>;
  aspectRatios?: Record<string, number>;
  mode: 'print' | 'preview';
  /** 预览模式下的缩放比例（打印模式下自动忽略，采用 1:1 物理尺寸） */
  previewScale?: number;
  selectedPageKey?: string | null;
  onSelectPage?: (page: BookPageDescriptor) => void;
  /** 仅渲染某一页（用于落版缩略图网格逐页控制） */
  onlyPageKey?: string;
}

/**
 * 每页左侧出版物竖排边尺 + 页脚页码（忠实继承原站 36px 竖排标尺气质）
 */
function SheetChrome({
  format,
  pageNumber,
  totalPages,
  sectionLabel,
  editionMark,
  children,
}: {
  format: PdfPageFormat;
  pageNumber: number;
  totalPages: number;
  sectionLabel: string;
  editionMark: string;
  children: React.ReactNode;
}) {
  const isA4 = format === 'a4';
  const folio = `${String(pageNumber).padStart(2, '0')} / ${String(totalPages).padStart(2, '0')}`;

  return (
    <div className="w-full h-full flex bg-[#E5E9EC] text-[#111315] select-text">
      {/* 左侧极细出版物竖排标尺（继承原站标志性视觉基因） */}
      <div className="w-[26px] shrink-0 border-r border-[rgba(17,19,21,0.14)] bg-[#E5E9EC] flex flex-col items-center justify-between py-3">
        <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/35 block shrink-0" />
        <div
          className="font-mono text-[7.5px] uppercase tracking-[0.14em] text-[#4A5056] whitespace-nowrap"
          style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
        >
          {editionMark} · LI CHENSHU
        </div>
        <div
          className="font-mono text-[8px] tracking-[0.1em] text-[#111315] tabular-nums"
          style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
        >
          P.{String(pageNumber).padStart(2, '0')}
        </div>
      </div>

      {/* 主内容栏 + 顶底极细 1px 眉脚 */}
      <div className="flex-1 min-w-0 h-full flex flex-col">
        <div
          className={`shrink-0 flex items-center justify-between border-b border-[rgba(17,19,21,0.14)] bg-[#E5E9EC] ${
            isA4 ? 'px-7 h-[32px]' : 'px-7 h-[28px]'
          }`}
        >
          <span className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#4A5056] truncate">
            {sectionLabel}
          </span>
          <span className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#4A5056] shrink-0">
            LI CHENSHU · 李晨澍
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">{children}</div>

        <div
          className={`shrink-0 flex items-center justify-between border-t border-[rgba(17,19,21,0.14)] bg-[#E5E9EC] ${
            isA4 ? 'px-7 h-[28px]' : 'px-7 h-[24px]'
          }`}
        >
          <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#4A5056]">
            SPATIAL &amp; DIGITAL PRACTICE MONOGRAPH
          </span>
          <span className="font-mono text-[8.5px] tracking-[0.1em] text-[#111315] tabular-nums">
            {folio}
          </span>
        </div>
      </div>
    </div>
  );
}

function ImageFrame({
  src,
  alt,
  className = '',
  imgClassName = '',
  fit = 'auto',
  slotAspect,
  naturalRatio,
  onRatioDetected,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fit?: 'cover' | 'contain' | 'auto';
  slotAspect?: number;
  naturalRatio?: number;
  onRatioDetected?: (url: string, ratio: number) => void;
}) {
  const [failed, setFailed] = useState(false);
  const [localRatio, setLocalRatio] = useState<number | undefined>(() =>
    getCachedAspect(src)
  );

  const ratio = naturalRatio ?? localRatio ?? getCachedAspect(src);
  const mismatch =
    ratio && slotAspect ? Math.max(ratio / slotAspect, slotAspect / ratio) : 1;
  const useContain =
    fit === 'contain' || (fit === 'auto' && Boolean(slotAspect && ratio && mismatch > 1.35));

  if (!src || failed) {
    return (
      <div
        className={`relative w-full h-full min-h-0 min-w-0 bg-[#DCE2E6] border border-[rgba(17,19,21,0.14)] flex flex-col items-center justify-center p-4 text-center ${className}`}
      >
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#4A5056]">
          ARCHIVE PLATE
        </span>
        <span className="font-sans-sc text-[11px] text-[#111315]/70 mt-1 line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full min-h-0 min-w-0 overflow-hidden pdf-avoid-break ${
        useContain ? 'bg-[#EEF1F3]' : 'bg-[#CBD2D8]'
      } ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="eager"
        decoding="sync"
        onError={() => setFailed(true)}
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            const r = img.naturalWidth / img.naturalHeight;
            setCachedAspect(src, r);
            setLocalRatio(r);
            onRatioDetected?.(src, r);
          }
        }}
        className={`absolute inset-0 w-full h-full ${
          useContain ? 'object-contain p-1.5' : 'object-cover'
        } ${imgClassName}`}
      />
    </div>
  );
}

/**
 * 1. 封面页（支持「满出血主图封面」与「留白图文封面」一键切换）
 */
function CoverSheet({
  edition,
  totalPages,
}: {
  edition: PdfEdition;
  totalPages: number;
}) {
  const { cover, format } = edition;
  const isA4 = format === 'a4';

  if (cover.layout === 'bleed') {
    return (
      <div className="w-full h-full relative bg-[#111315] text-[#111315] overflow-hidden">
        {/* 满出血建筑/空间主图 */}
        <ImageFrame
          src={cover.coverImageUrl}
          alt={cover.headline}
          fit="cover"
          className="absolute inset-0 w-full h-full"
          imgClassName="grayscale contrast-[1.06] brightness-[0.86]"
        />
        {/* 柔和测量暗角保证可读性 */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(17,19,21,0.42) 0%, rgba(17,19,21,0.16) 45%, rgba(17,19,21,0.58) 100%)',
          }}
        />

        {/* 顶部通栏出版物眉标 */}
        <div className="absolute top-0 inset-x-0 px-8 py-4 bg-[#E5E9EC]/88 border-b border-[rgba(17,19,21,0.18)] flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#111315]">
            <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/40 inline-block" />
            <span>LI CHENSHU · 李晨澍</span>
          </div>
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#4A5056]">
            {cover.editionMark} · {String(totalPages).padStart(2, '0')} PAGES
          </span>
        </div>

        {/* 底部纯白锐角展签主标题块（严格零圆角） */}
        <div
          className={`absolute left-8 right-8 bottom-8 bg-[#FFFFFF] border border-[#111315]/25 ${
            isA4 ? 'p-8' : 'p-7 max-w-[660px]'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[rgba(17,19,21,0.14)] pb-2.5 mb-4">
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#4A5056]">
              PORTFOLIO MONOGRAPH // COVER PLATE
            </span>
            <span className="w-2.5 h-2.5 bg-[#32F2EC] border border-[#111315]/30 inline-block" />
          </div>

          {cover.dedication.trim() && (
            <div className="mb-3 inline-flex items-center gap-2 bg-[#E5E9EC] px-2.5 py-1 border border-[rgba(17,19,21,0.14)]">
              <span className="w-1.5 h-1.5 bg-[#32F2EC] inline-block" />
              <span className="font-mono text-[9.5px] tracking-[0.08em] text-[#111315]">
                {cover.dedication}
              </span>
            </div>
          )}

          <h1
            className={`font-serif-sc font-extralight tracking-[0.04em] text-[#111315] leading-[1.16] ${
              isA4 ? 'text-[52px]' : 'text-[48px]'
            }`}
          >
            {cover.headline}
          </h1>

          <p className="mt-3 font-sans-sc text-[13px] text-[#4A5056] leading-[1.6]">
            <CjkText text={cover.subtitle} />
          </p>

          <div className="mt-5 pt-3 border-t border-[rgba(17,19,21,0.12)] flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.1em] text-[#4A5056]">
            <span>CAFA / UCL BARTLETT · DESIGN DIRECTOR &amp; PARTNER</span>
            <span>SHANGHAI · 31°13&apos;N 121°28&apos;E</span>
          </div>
        </div>
      </div>
    );
  }

  // 留白图文封面（Editorial Monograph Split）
  return (
    <div className="w-full h-full flex bg-[#E5E9EC] text-[#111315] monograph-grid-light">
      {/* 左侧出版物边尺 */}
      <div className="w-[30px] shrink-0 border-r border-[rgba(17,19,21,0.14)] bg-[#E5E9EC] flex flex-col items-center justify-between py-4">
        <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/35 block" />
        <div
          className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#4A5056]"
          style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
        >
          ISSUE 2026 // SHANGHAI · 31°13&apos;N 121°28&apos;E
        </div>
        <div
          className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#111315]"
          style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
        >
          COVER
        </div>
      </div>

      <div
        className={`flex-1 min-w-0 h-full grid ${
          isA4 ? 'grid-rows-12' : 'grid-cols-12'
        }`}
      >
        {/* 排版宣言区 */}
        <div
          className={`${
            isA4
              ? 'row-span-6 p-9 border-b border-[rgba(17,19,21,0.14)]'
              : 'col-span-7 p-10 border-r border-[rgba(17,19,21,0.14)]'
          } flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between border-b border-[rgba(17,19,21,0.14)] pb-3">
            <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#111315] font-medium">
              ● LI CHENSHU · 李晨澍
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#4A5056]">
              {cover.editionMark}
            </span>
          </div>

          <div className="space-y-4 my-auto py-4">
            {cover.dedication.trim() && (
              <div className="inline-flex items-center gap-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] px-3 py-1.5">
                <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/30 inline-block shrink-0" />
                <span className="font-mono text-[9.5px] tracking-[0.06em] text-[#111315]">
                  {cover.dedication}
                </span>
              </div>
            )}

            <h1
              className={`font-serif-sc font-extralight tracking-[0.04em] text-[#111315] leading-[1.14] ${
                isA4 ? 'text-[56px]' : 'text-[60px]'
              }`}
            >
              {cover.headline}
            </h1>

            <div className="flex items-center gap-3">
              <span className="w-8 h-[2px] bg-[#32F2EC] inline-block" />
              <span className="font-editorial text-[16px] text-[#4A5056]">
                Present, and Practical.
              </span>
            </div>

            <p className="font-sans-sc text-[13px] text-[#4A5056] leading-[1.65] max-w-[440px]">
              <CjkText text={cover.subtitle} />
            </p>
          </div>

          <div className="pt-3 border-t border-[rgba(17,19,21,0.14)] flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.1em] text-[#4A5056]">
            <span>CAFA / UCL BARTLETT · DESIGN DIRECTOR &amp; PARTNER</span>
            <span>{String(totalPages).padStart(2, '0')} PAGES</span>
          </div>
        </div>

        {/* 右侧 / 下侧 主视觉实景画幅 */}
        <div
          className={`${
            isA4 ? 'row-span-6 p-8' : 'col-span-5 p-7'
          } min-h-0 overflow-hidden bg-[#DCE2E6]/70 flex flex-col justify-between gap-4`}
        >
          <div className="relative flex-1 min-h-0 border border-[rgba(17,19,21,0.18)] overflow-hidden">
            <ImageFrame
              src={cover.coverImageUrl}
              alt={cover.headline}
              fit="cover"
              className="w-full h-full"
              imgClassName="grayscale contrast-[1.06]"
            />
            <div className="absolute bottom-3 left-3 right-3 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] px-3.5 py-2.5 flex items-center justify-between">
              <span className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                SELECTED ARCHIVE // {edition.name}
              </span>
              <span className="w-2 h-2 bg-[#32F2EC] inline-block shrink-0" />
            </div>
          </div>

          <div className="grid grid-cols-2 border border-[rgba(17,19,21,0.14)] bg-[#EEF1F3] divide-x divide-[rgba(17,19,21,0.14)]">
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[15px] text-[#111315]">20+</div>
              <div className="font-sans-sc text-[9.5px] text-[#4A5056]">落地空间项目</div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[15px] text-[#111315]">80%</div>
              <div className="font-sans-sc text-[9.5px] text-[#4A5056]">招投标中标率</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 2. 关于与理念页（同步原站 About 内容 + 可选纸面专属投递附言）
 */
function AboutSheet({
  edition,
  pageNumber,
  totalPages,
}: {
  edition: PdfEdition;
  pageNumber: number;
  totalPages: number;
}) {
  const isA4 = edition.format === 'a4';
  const foreword = edition.printOnly.tailoredForeword.trim();

  return (
    <SheetChrome
      format={edition.format}
      pageNumber={pageNumber}
      totalPages={totalPages}
      sectionLabel="SECTION 01 // ABOUT & MANIFESTO · 关于与理念"
      editionMark={edition.cover.editionMark}
    >
      <div
        className={`w-full h-full grid ${
          isA4 ? 'grid-rows-12' : 'grid-cols-12'
        }`}
      >
        {/* 主叙事与方法论 */}
        <div
          className={`${
            isA4
              ? 'row-span-7 p-8 border-b border-[rgba(17,19,21,0.14)]'
              : 'col-span-8 p-7 border-r border-[rgba(17,19,21,0.14)]'
          } flex flex-col justify-between bg-[#E5E9EC]`}
        >
          <div className="space-y-3.5">
            <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#4A5056]">
              STATEMENT // 创作者自述
            </div>

            <h2
              className={`font-serif-sc font-extralight text-[#111315] leading-[1.24] ${
                isA4 ? 'text-[30px]' : 'text-[27px]'
              }`}
            >
              <span className="block">{SITE_ABOUT_SNAPSHOT.headlineLines[0]}</span>
              <span className="block">{SITE_ABOUT_SNAPSHOT.headlineLines[1]}</span>
            </h2>

            {foreword && (
              <div className="bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] p-3.5 space-y-1">
                <div className="flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                  <span>EDITION NOTE // 投递附言</span>
                  <span className="w-1.5 h-1.5 bg-[#32F2EC] inline-block" />
                </div>
                <p className="font-sans-sc text-[11px] leading-[1.58] text-[#111315]">
                  <CjkText text={foreword} />
                </p>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              {SITE_ABOUT_SNAPSHOT.bioParagraphs.map((para, i) => (
                <p
                  key={i}
                  className="font-sans-sc text-[11.2px] leading-[1.6] text-[#111315]/80"
                >
                  <CjkText text={para} minTailChars={5} />
                </p>
              ))}
            </div>
          </div>

          {/* 三个操盘方法论切片 */}
          <div className="pt-3 border-t border-[rgba(17,19,21,0.14)]">
            <div className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#4A5056] mb-2">
              OPERATING PRINCIPLES // 我会这样做……
            </div>
            <div className="grid grid-cols-3 border border-[rgba(17,19,21,0.14)] bg-[#EEF1F3] divide-x divide-[rgba(17,19,21,0.14)]">
              {SITE_ABOUT_SNAPSHOT.methodologySlices.map((m) => (
                <div key={m.index} className="p-2.5 space-y-1">
                  <div className="flex items-center justify-between font-mono text-[8px] text-[#4A5056]">
                    <span className="bg-[#32F2EC] text-[#111315] px-1 font-medium">
                      {m.index}
                    </span>
                    <span className="truncate ml-1">{m.en}</span>
                  </div>
                  <div className="font-serif-sc font-normal text-[11.5px] text-[#111315] leading-snug">
                    {m.title}
                  </div>
                  <p className="font-sans-sc text-[9.8px] leading-[1.5] text-[#4A5056]">
                    <CjkText text={m.body} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 肖像 + 核心数字背书 */}
        <div
          className={`${
            isA4 ? 'row-span-5 p-7 grid grid-cols-12 gap-5' : 'col-span-4 p-6 flex flex-col justify-between gap-4'
          } min-h-0 overflow-hidden bg-[#DCE2E6]/65`}
        >
          <div
            className={`relative border border-[rgba(17,19,21,0.18)] bg-[#CBD2D8] overflow-hidden ${
              isA4 ? 'col-span-5 h-full min-h-0' : 'flex-1 min-h-0'
            }`}
          >
            <div className="w-full h-full scale-[1.18] origin-[49%_82%]">
              <ImageFrame
                src={SITE_ABOUT_SNAPSHOT.portraitImage}
                alt="李晨澍肖像"
                fit="cover"
                className="w-full h-full"
                imgClassName="object-[49%_50%] grayscale contrast-[1.06]"
              />
            </div>
            <div className="absolute top-0 right-0 bottom-0 w-[4px] bg-[#32F2EC]/85 mix-blend-multiply" />
            <div className="absolute bottom-2.5 left-2.5 right-3.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] px-3 py-2 flex items-center justify-between">
              <span className="font-serif-sc text-[12px] text-[#111315]">李晨澍 · Li Chenshu</span>
              <span className="font-mono text-[8px] text-[#4A5056]">SHANGHAI</span>
            </div>
          </div>

          <div
            className={`${
              isA4 ? 'col-span-7 flex flex-col justify-between' : ''
            } grid grid-cols-2 border border-[rgba(17,19,21,0.14)] bg-[#FFFFFF]`}
          >
            {SITE_ABOUT_SNAPSHOT.metrics.map((metric, idx) => (
              <div
                key={metric.en}
                className={`p-2.5 ${idx % 2 === 1 ? 'border-l border-[rgba(17,19,21,0.12)]' : ''} ${
                  idx >= 2 ? 'border-t border-[rgba(17,19,21,0.12)]' : ''
                }`}
              >
                <div className="font-mono text-[16px] text-[#111315] leading-tight">
                  {metric.value}
                </div>
                <div className="font-mono text-[7.5px] uppercase tracking-[0.08em] text-[#4A5056]">
                  {metric.en}
                </div>
                <div className="font-sans-sc text-[9.5px] text-[#111315]/75 mt-0.5">
                  {metric.zh}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SheetChrome>
  );
}

/**
 * 3. 可选：一页式正式简历页（Print-Only Layer，保护隐私，仅存于本地与导出 PDF）
 */
function PrintCvSheet({
  edition,
  pageNumber,
  totalPages,
}: {
  edition: PdfEdition;
  pageNumber: number;
  totalPages: number;
}) {
  const { printOnly, format } = edition;
  const isA4 = format === 'a4';

  return (
    <SheetChrome
      format={format}
      pageNumber={pageNumber}
      totalPages={totalPages}
      sectionLabel="CURRICULUM VITAE // 一页式正式履历（纸面专享）"
      editionMark={edition.cover.editionMark}
    >
      <div
        className={`w-full h-full flex flex-col justify-between bg-[#E5E9EC] overflow-hidden ${
          isA4 ? 'p-7 gap-5' : 'px-6 py-5 gap-3.5'
        }`}
      >
        {/* 1. 抬头 + 私密联系方式带（上下严格等距留白） */}
        <div
          className={`shrink-0 bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] flex items-center justify-between gap-6 ${
            isA4 ? 'px-6 py-4' : 'px-5 py-3.5'
          }`}
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-baseline gap-3">
              <h2 className="font-serif-sc font-light text-[23px] text-[#111315] leading-none">
                李晨澍
              </h2>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#4A5056]">
                LI CHENSHU
              </span>
              <span className="bg-[#32F2EC] text-[#111315] font-mono text-[8.5px] px-1.5 py-0.5 leading-none">
                PRINT CV
              </span>
            </div>
            <div className="font-sans-sc text-[10.8px] text-[#4A5056] leading-snug">
              {printOnly.availability}
            </div>
          </div>

          <div className="text-right space-y-0.5 font-mono text-[9.5px] text-[#111315] shrink-0 leading-[1.45]">
            {printOnly.privatePhone.trim() && (
              <div>TEL · {printOnly.privatePhone}</div>
            )}
            {printOnly.privateEmail.trim() && (
              <div>MAIL · {printOnly.privateEmail}</div>
            )}
            {printOnly.privateWechat.trim() && (
              <div>WECHAT · {printOnly.privateWechat}</div>
            )}
            <div className="font-sans-sc text-[10px] text-[#4A5056] pt-0.5">{printOnly.city}</div>
          </div>
        </div>

        {/* 2. 主体履历区（16:9 左 7 栏工作履历 + 右 5 栏教育背景；A4 上下舒展排布，块内上下留白完全对称） */}
        <div
          className={`flex-1 min-h-0 grid ${
            isA4 ? 'grid-cols-1 grid-rows-[1.25fr_1fr] gap-5' : 'grid-cols-12 gap-4'
          }`}
        >
          {/* 工作履历 */}
          <div
            className={`${
              isA4 ? 'px-6 py-5' : 'col-span-7 px-5 py-4'
            } min-h-0 border border-[rgba(17,19,21,0.14)] bg-[#EEF1F3] flex flex-col justify-between overflow-hidden`}
          >
            <div className="shrink-0 flex items-center justify-between border-b border-[rgba(17,19,21,0.14)] pb-2">
              <span className="font-serif-sc font-light text-[15.5px] text-[#111315] leading-none">
                工作履历
              </span>
              <span className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                EXPERIENCE
              </span>
            </div>

            <div className="flex-1 min-h-0 flex flex-col justify-center py-2">
              <div className="divide-y divide-[rgba(17,19,21,0.12)]">
                {printOnly.experiences.map((exp) => (
                  <div
                    key={exp.id}
                    className={`${isA4 ? 'py-4' : 'py-3'} first:pt-0 last:pb-0 space-y-1`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-serif-sc font-normal text-[14px] text-[#111315] leading-snug">
                        {exp.role}
                      </span>
                      <span className="font-mono text-[9px] text-[#111315] bg-[#FFFFFF] border border-[rgba(17,19,21,0.14)] px-1.5 py-0.5 shrink-0 leading-none">
                        {exp.period}
                      </span>
                    </div>
                    <div className="font-sans-sc text-[10.5px] text-[#4A5056]">{exp.org}</div>
                    <p className="font-sans-sc text-[10.6px] leading-[1.56] text-[#111315]/82 pt-0.5">
                      <CjkText text={exp.summary} />
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="shrink-0 pt-2.5 border-t border-[rgba(17,19,21,0.12)] flex items-center justify-between font-mono text-[8.5px] text-[#4A5056]">
              <span>20+ DELIVERED PROJECTS · 80% TENDER WIN RATE</span>
              <span>10–20 CROSS-DISCIPLINARY TEAM</span>
            </div>
          </div>

          {/* 教育背景 */}
          <div
            className={`${
              isA4 ? 'px-6 py-5' : 'col-span-5 px-5 py-4'
            } min-h-0 border border-[rgba(17,19,21,0.14)] bg-[#DCE2E6]/55 flex flex-col justify-between overflow-hidden`}
          >
            <div className="shrink-0 flex items-center justify-between border-b border-[rgba(17,19,21,0.14)] pb-2">
              <span className="font-serif-sc font-light text-[15.5px] text-[#111315] leading-none">
                教育背景
              </span>
              <span className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                EDUCATION
              </span>
            </div>

            <div className="flex-1 min-h-0 flex flex-col justify-center py-2">
              <div
                className={
                  isA4
                    ? 'grid grid-cols-2 gap-6 divide-x divide-[rgba(17,19,21,0.12)]'
                    : 'divide-y divide-[rgba(17,19,21,0.12)]'
                }
              >
                {printOnly.educations.map((edu, idx) => (
                  <div
                    key={edu.id}
                    className={`${
                      isA4
                        ? idx > 0
                          ? 'pl-6 space-y-1'
                          : 'space-y-1'
                        : 'py-3 first:pt-0 last:pb-0 space-y-0.5'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-[9px] tracking-[0.06em] text-[#4A5056]">
                          {edu.schoolEn}
                        </div>
                        <div className="font-serif-sc font-normal text-[13px] text-[#111315] leading-snug">
                          {edu.schoolZh}
                        </div>
                      </div>
                      <span className="font-mono text-[8.5px] bg-[#FFFFFF] border border-[rgba(17,19,21,0.15)] px-1.5 py-0.5 text-[#111315] shrink-0 leading-none">
                        {edu.period}
                      </span>
                    </div>
                    <div className="font-sans-sc text-[10px] text-[#4A5056]">{edu.degree}</div>
                    {edu.note && (
                      <p className="font-sans-sc text-[10px] leading-[1.52] text-[#111315]/75 pt-0.5">
                        {edu.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="shrink-0 pt-2.5 border-t border-[rgba(17,19,21,0.12)] flex items-center justify-between font-mono text-[8.5px] text-[#4A5056]">
              <span>CAFA · B.ARCH</span>
              <span>UCL BARTLETT · M.ARCH</span>
            </div>
          </div>
        </div>

        {/* 3. 通栏核心能力矩阵（3列×2行或2列×3行自然贴合高度，上下内边距严格对称，绝不挤压底边） */}
        <div
          className={`shrink-0 border border-[rgba(17,19,21,0.14)] bg-[#FFFFFF] ${
            isA4 ? 'px-6 py-5' : 'px-5 py-4'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[rgba(17,19,21,0.14)] pb-2 mb-3">
            <span className="font-serif-sc font-light text-[15px] text-[#111315] leading-none">
              核心能力矩阵
            </span>
            <span className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
              CAPABILITIES
            </span>
          </div>
          <ul
            className={`grid ${
              isA4 ? 'grid-cols-2 gap-x-8 gap-y-2.5' : 'grid-cols-3 gap-x-6 gap-y-2'
            }`}
          >
            {printOnly.coreSkills.map((skill, idx) => (
              <li
                key={idx}
                className="flex items-center gap-2 font-sans-sc text-[10.5px] leading-[1.4] text-[#111315]/88"
              >
                <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/35 shrink-0" />
                <span className="truncate">{skill}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SheetChrome>
  );
}

/**
 * 4. 瑞士风格单页多栏自动页码总目录页（2~3 栏均衡分栏，杜绝跨页落单与中段大空洞）
 */
function IndexSheet({
  edition,
  page,
  indexGroups,
  totalPages,
}: {
  edition: PdfEdition;
  page: BookPageDescriptor;
  indexGroups: IndexEntryItem[];
  totalPages: number;
}) {
  const isA4 = edition.format === 'a4';

  type FlatRow =
    | {
        kind: 'chapter';
        number: string;
        titleZh: string;
        titleEn: string;
        pageNumber?: number;
      }
    | {
        kind: 'project';
        title: string;
        location: string;
        year: string;
        role: string;
        pageNumber: number;
        sourceType: 'spatial' | 'ai-lab';
      };

  const flatRows: FlatRow[] = [];
  for (const grp of indexGroups) {
    flatRows.push({
      kind: 'chapter',
      number: grp.chapterNumber,
      titleZh: grp.chapterTitleZh,
      titleEn: grp.chapterTitleEn,
      pageNumber: grp.chapterPageNumber,
    });
    for (const p of grp.projects) {
      flatRows.push({
        kind: 'project',
        title: p.title,
        location: p.location,
        year: p.year,
        role: p.role,
        pageNumber: p.pageNumber,
        sourceType: p.sourceType,
      });
    }
  }

  const start = page.indexSliceStart ?? 0;
  const end = page.indexSliceEnd ?? flatRows.length;
  const visibleRows = flatRows.slice(start, end);
  const totalSelectedWorks = indexGroups.reduce((s, g) => s + g.projects.length, 0);

  // 16:9 下作品多于 8 项自动 3 栏，8 项及以内 2 栏；A4 竖版统一 2 栏
  const colCount = isA4 ? 2 : totalSelectedWorks > 8 || visibleRows.length > 10 ? 3 : 2;

  // 按视觉权重均衡分配至各栏，且禁止章节标题孤立在某栏最底部
  const columns: FlatRow[][] = Array.from({ length: colCount }, () => []);
  const rowWeight = (r: FlatRow) => (r.kind === 'chapter' ? 1.45 : 1);
  const totalWeight = visibleRows.reduce((sum, r) => sum + rowWeight(r), 0);
  const targetPerCol = totalWeight / colCount;

  let currentCol = 0;
  let currentWeight = 0;
  for (let i = 0; i < visibleRows.length; i++) {
    const row = visibleRows[i];
    const w = rowWeight(row);
    const isLastCol = currentCol === colCount - 1;

    if (!isLastCol && columns[currentCol].length > 0) {
      const nextWeight = currentWeight + w;
      const wouldOrphanChapter =
        row.kind === 'chapter' && currentWeight + w + 1 > targetPerCol * 1.08;
      const exceedsTarget =
        row.kind === 'project' &&
        currentWeight >= targetPerCol * 0.92 &&
        nextWeight > targetPerCol * 1.05;

      if (wouldOrphanChapter || exceedsTarget) {
        currentCol += 1;
        currentWeight = 0;
      }
    }

    columns[currentCol].push(row);
    currentWeight += w;
  }

  const compact = visibleRows.length > 18;

  return (
    <SheetChrome
      format={edition.format}
      pageNumber={page.pageNumber}
      totalPages={totalPages}
      sectionLabel="CONTENTS // SWISS EDITION INDEX · 全书总目录"
      editionMark={edition.cover.editionMark}
    >
      <div className={`w-full h-full flex flex-col bg-[#E5E9EC] ${isA4 ? 'p-8' : 'px-8 py-6'}`}>
        <div className="shrink-0 flex items-end justify-between border-b border-[rgba(17,19,21,0.22)] pb-3 mb-4">
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#4A5056]">
              TABLE OF CONTENTS · {edition.name}
            </div>
            <h2
              className={`font-serif-sc font-extralight text-[#111315] leading-tight mt-0.5 ${
                isA4 ? 'text-[34px]' : 'text-[28px]'
              }`}
            >
              作品目录索引
            </h2>
          </div>
          <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] text-right">
            <div>{totalSelectedWorks} SELECTED WORKS</div>
            <div className="text-[#111315]">
              AUTO-PAGINATED · {String(totalPages).padStart(2, '0')}P
            </div>
          </div>
        </div>

        {/* 瑞士 2~3 栏紧致网格：每栏带极细 1px 垂线，消除单行中段大空白 */}
        <div
          className={`flex-1 min-h-0 grid ${
            colCount === 3 ? 'grid-cols-3' : 'grid-cols-2'
          } divide-x divide-[rgba(17,19,21,0.14)] overflow-hidden`}
        >
          {columns.map((colRows, cIdx) => (
            <div
              key={`col-${cIdx}`}
              className={`min-w-0 min-h-0 flex flex-col justify-start ${
                cIdx === 0
                  ? 'pr-5'
                  : cIdx === colCount - 1
                  ? 'pl-5'
                  : 'px-5'
              }`}
            >
              {colRows.map((row, i) => {
                if (row.kind === 'chapter') {
                  return (
                    <div
                      key={`ch-${cIdx}-${i}`}
                      className={`border-b border-[#111315]/28 pb-1.5 ${
                        i === 0 ? 'pt-0' : compact ? 'pt-3' : 'pt-4'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="bg-[#32F2EC] text-[#111315] font-mono text-[9px] px-1.5 py-0.5 font-medium shrink-0">
                            {row.number}
                          </span>
                          <span className="font-serif-sc font-normal text-[13px] text-[#111315] truncate">
                            {row.titleZh}
                          </span>
                        </div>
                        {row.pageNumber && (
                          <span className="font-mono text-[9.5px] text-[#4A5056] tabular-nums shrink-0">
                            P.{String(row.pageNumber).padStart(2, '0')}
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-[#4A5056] truncate mt-0.5 pl-[26px]">
                        {row.titleEn}
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={`pr-${cIdx}-${i}`}
                    className={`flex items-start justify-between gap-3 border-b border-[rgba(17,19,21,0.1)] ${
                      compact ? 'py-1.5' : 'py-2'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-serif-sc font-light text-[12.5px] text-[#111315] leading-snug truncate">
                        {row.title}
                      </div>
                      <div className="font-sans-sc text-[9.2px] text-[#4A5056] truncate mt-0.5">
                        {row.location} · {row.year}
                        {row.role ? ` · ${row.role}` : ''}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] font-medium text-[#111315] tabular-nums shrink-0 pt-0.5">
                      {String(row.pageNumber).padStart(2, '0')}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </SheetChrome>
  );
}

/**
 * 5. 章节扉页（高留白瑞士出版物扉页）
 */
function ChapterDividerSheet({
  edition,
  page,
  totalPages,
  projectCount,
}: {
  edition: PdfEdition;
  page: BookPageDescriptor;
  totalPages: number;
  projectCount: number;
}) {
  const chapter = edition.chapters.find((c) => c.id === page.chapterId);
  const numStr = String(page.chapterIndex ?? 1).padStart(2, '0');
  const isA4 = edition.format === 'a4';

  if (!chapter) return null;

  return (
    <SheetChrome
      format={edition.format}
      pageNumber={page.pageNumber}
      totalPages={totalPages}
      sectionLabel={`CHAPTER ${numStr} // ${chapter.titleEn}`}
      editionMark={edition.cover.editionMark}
    >
      <div className="w-full h-full bg-[#DCE2E6]/75 monograph-grid-light p-10 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#4A5056]">
            CHAPTER DIVIDER · 章节扉页
          </span>
          <span className="bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] px-3 py-1 font-mono text-[9.5px] text-[#111315]">
            {String(projectCount).padStart(2, '0')} SELECTED WORKS
          </span>
        </div>

        <div className={`my-auto ${isA4 ? 'space-y-6' : 'grid grid-cols-12 items-end gap-8'}`}>
          <div className={isA4 ? '' : 'col-span-4'}>
            <div className="font-mono text-[110px] leading-[0.88] font-normal text-[#111315] tracking-tight tabular-nums">
              {numStr}
            </div>
            <div className="mt-4 w-16 h-[3px] bg-[#32F2EC]" />
          </div>

          <div className={`${isA4 ? 'space-y-4' : 'col-span-8 space-y-4 border-l border-[rgba(17,19,21,0.16)] pl-8'}`}>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#4A5056]">
              {chapter.titleEn}
            </div>
            <h2
              className={`font-serif-sc font-extralight text-[#111315] leading-[1.18] ${
                isA4 ? 'text-[46px]' : 'text-[44px]'
              }`}
            >
              {chapter.titleZh}
            </h2>
            {chapter.description && (
              <p className="font-sans-sc text-[12.5px] leading-[1.68] text-[#4A5056] max-w-[520px]">
                <CjkText text={chapter.description} minTailChars={5} />
              </p>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-[rgba(17,19,21,0.14)] flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.1em] text-[#4A5056]">
          <span>LI CHENSHU PORTFOLIO MONOGRAPH</span>
          <span>SECTION {numStr}</span>
        </div>
      </div>
    </SheetChrome>
  );
}

/**
 * 横竖比例自适应画册图集排版引擎：
 * 自动根据每张图片的真实宽高比（竖图 / 横图 / 方图）与画幅（16:9 / A4）匹配最优网格，
 * 并通过 slotAspect + absolute inset-0 彻底杜绝图片裁切崩坏与溢出隐藏。
 */
function AdaptiveGalleryGrid({
  images,
  aspectRatios,
  format,
  projectTitle,
  onRatioDetected,
  firstPlateOverlay,
  plateNumberOffset = 0,
}: {
  images: UnifiedProjectImage[];
  aspectRatios: Record<string, number>;
  format: PdfPageFormat;
  projectTitle: string;
  onRatioDetected: (url: string, ratio: number) => void;
  firstPlateOverlay?: React.ReactNode;
  plateNumberOffset?: number;
}) {
  const isA4 = format === 'a4';
  const count = images.length;

  const indexed = images.map((img, i) => {
    const ratio = aspectRatios[img.url] ?? getCachedAspect(img.url);
    return {
      img,
      origIndex: i,
      plateNum: plateNumberOffset + i + 1,
      ratio,
      orientation: classifyAspect(ratio),
    };
  });

  const portraits = indexed.filter((x) => x.orientation === 'portrait');
  const landscapes = indexed.filter((x) => x.orientation !== 'portrait');

  const renderTile = (
    item: (typeof indexed)[number],
    slotAspect: number,
    extraClass = ''
  ) => (
    <div
      key={`${item.img.url}-${item.origIndex}`}
      className={`relative min-h-0 min-w-0 border border-[rgba(17,19,21,0.16)] bg-[#EEF1F3] overflow-hidden pdf-avoid-break ${extraClass}`}
    >
      <ImageFrame
        src={item.img.url}
        alt={item.img.caption || projectTitle}
        slotAspect={slotAspect}
        naturalRatio={item.ratio}
        onRatioDetected={onRatioDetected}
      />
      {item.origIndex === 0 && firstPlateOverlay}
      <div className="absolute bottom-2 left-2 bg-[#FFFFFF]/92 border border-[rgba(17,19,21,0.16)] px-1.5 py-0.5 font-mono text-[7.5px] tracking-[0.08em] text-[#111315] pointer-events-none">
        PLATE {String(item.plateNum).padStart(2, '0')}
      </div>
    </div>
  );

  if (count === 0) return null;

  // === 1 张图 ===
  if (count === 1) {
    const item = indexed[0];
    if (!isA4 && item.orientation === 'portrait') {
      return (
        <div className="w-full h-full min-h-0 flex items-center justify-center">
          {renderTile(item, 0.72, 'h-full w-[380px] max-w-full')}
        </div>
      );
    }
    return (
      <div className="w-full h-full min-h-0 flex items-center justify-center">
        {renderTile(item, isA4 ? 0.74 : 2.0, 'w-full h-full')}
      </div>
    );
  }

  // === 2 张图 ===
  if (count === 2) {
    // 2 竖图
    if (portraits.length === 2) {
      if (isA4) {
        return (
          <div className="w-full h-full min-h-0 flex items-center">
            <div className="w-full h-[64%] grid grid-cols-2 gap-4 min-h-0">
              {renderTile(portraits[0], 0.65)}
              {renderTile(portraits[1], 0.65)}
            </div>
          </div>
        );
      }
      return (
        <div className="w-full h-full min-h-0 flex justify-center">
          <div className="h-full w-[760px] max-w-full grid grid-cols-2 gap-4 min-h-0">
            {renderTile(portraits[0], 0.75)}
            {renderTile(portraits[1], 0.75)}
          </div>
        </div>
      );
    }

    // 2 横图/方图
    if (portraits.length === 0) {
      if (isA4) {
        return (
          <div className="w-full h-full min-h-0 grid grid-rows-2 gap-3.5">
            {renderTile(landscapes[0], 1.5)}
            {renderTile(landscapes[1], 1.5)}
          </div>
        );
      }
      return (
        <div className="w-full h-full min-h-0 flex items-center">
          <div className="w-full h-[80%] grid grid-cols-2 gap-4 min-h-0">
            {renderTile(landscapes[0], 1.35)}
            {renderTile(landscapes[1], 1.35)}
          </div>
        </div>
      );
    }

    // 1 横 + 1 竖
    const L = landscapes[0];
    const P = portraits[0];
    if (isA4) {
      return (
        <div className="w-full h-full min-h-0 grid grid-rows-12 gap-3.5">
          {renderTile(L, 1.75, 'row-span-5')}
          <div className="row-span-7 min-h-0 flex justify-center">
            {renderTile(P, 0.72, 'h-full w-[420px] max-w-full')}
          </div>
        </div>
      );
    }
    return (
      <div className="w-full h-full min-h-0 grid grid-cols-12 gap-4">
        <div className="col-span-7 min-h-0 flex items-center">
          {renderTile(L, 1.4, 'w-full h-[86%]')}
        </div>
        {renderTile(P, 0.78, 'col-span-5')}
      </div>
    );
  }

  // === 3 张图 ===
  if (count === 3) {
    // 3 竖图（16:9 三列竖排接近精确 2:3 黄金画幅）
    if (portraits.length === 3) {
      if (isA4) {
        return (
          <div className="w-full h-full min-h-0 grid grid-rows-2 gap-3.5">
            <div className="min-h-0 grid grid-cols-2 gap-3.5">
              {renderTile(portraits[0], 0.74)}
              {renderTile(portraits[1], 0.74)}
            </div>
            <div className="min-h-0 flex justify-center">
              {renderTile(portraits[2], 0.74, 'h-full w-[50%]')}
            </div>
          </div>
        );
      }
      return (
        <div className="w-full h-full min-h-0 grid grid-cols-3 gap-3.5">
          {renderTile(portraits[0], 0.7)}
          {renderTile(portraits[1], 0.7)}
          {renderTile(portraits[2], 0.7)}
        </div>
      );
    }

    // 2 竖 + 1 横
    if (portraits.length === 2 && landscapes.length === 1) {
      if (isA4) {
        return (
          <div className="w-full h-full min-h-0 grid grid-rows-12 gap-3.5">
            {renderTile(landscapes[0], 1.78, 'row-span-5')}
            <div className="row-span-7 min-h-0 grid grid-cols-2 gap-3.5">
              {renderTile(portraits[0], 0.64)}
              {renderTile(portraits[1], 0.64)}
            </div>
          </div>
        );
      }
      return (
        <div className="w-full h-full min-h-0 grid grid-cols-12 gap-3.5">
          <div className="col-span-5 min-h-0 flex items-center">
            {renderTile(landscapes[0], 1.32, 'w-full h-[74%]')}
          </div>
          <div className="col-span-7 min-h-0 grid grid-cols-2 gap-3.5">
            {renderTile(portraits[0], 0.62)}
            {renderTile(portraits[1], 0.62)}
          </div>
        </div>
      );
    }

    // 1 竖 + 2 横
    if (portraits.length === 1 && landscapes.length === 2) {
      if (isA4) {
        return (
          <div className="w-full h-full min-h-0 grid grid-rows-12 gap-3.5">
            <div className="row-span-6 min-h-0 grid grid-cols-12 gap-3.5">
              {renderTile(portraits[0], 0.64, 'col-span-5')}
              {renderTile(landscapes[0], 0.9, 'col-span-7')}
            </div>
            {renderTile(landscapes[1], 1.5, 'row-span-6')}
          </div>
        );
      }
      return (
        <div className="w-full h-full min-h-0 flex justify-center">
          <div className="w-[940px] max-w-full h-full min-h-0 grid grid-cols-12 gap-3.5">
            {renderTile(portraits[0], 0.72, 'col-span-5')}
            <div className="col-span-7 min-h-0 grid grid-rows-2 gap-3.5">
              {renderTile(landscapes[0], 2.0)}
              {renderTile(landscapes[1], 2.0)}
            </div>
          </div>
        </div>
      );
    }

    // 3 横图/方图
    if (isA4) {
      return (
        <div className="w-full h-full min-h-0 grid grid-rows-12 gap-3.5">
          {renderTile(landscapes[0], 1.4, 'row-span-7')}
          <div className="row-span-5 min-h-0 grid grid-cols-2 gap-3.5">
            {renderTile(landscapes[1], 0.95)}
            {renderTile(landscapes[2], 0.95)}
          </div>
        </div>
      );
    }
    return (
      <div className="w-full h-full min-h-0 grid grid-cols-12 gap-3.5">
        {renderTile(landscapes[0], 1.25, 'col-span-7')}
        <div className="col-span-5 min-h-0 grid grid-rows-2 gap-3.5">
          {renderTile(landscapes[1], 1.8)}
          {renderTile(landscapes[2], 1.8)}
        </div>
      </div>
    );
  }

  // === 4 张图 ===
  if (count === 4) {
    // 4 竖图
    if (portraits.length === 4) {
      if (isA4) {
        return (
          <div className="w-full h-full min-h-0 grid grid-cols-2 grid-rows-2 gap-3.5">
            {portraits.map((p) => renderTile(p, 0.74))}
          </div>
        );
      }
      return (
        <div className="w-full h-full min-h-0 grid grid-cols-4 gap-3">
          {portraits.map((p) => renderTile(p, 0.54))}
        </div>
      );
    }

    // 2 竖 + 2 横（16:9 下左 7 列排 2 竖图=精确 0.61，右 5 列上下排 2 横图=精确 1.80）
    if (portraits.length === 2 && landscapes.length === 2) {
      if (isA4) {
        return (
          <div className="w-full h-full min-h-0 grid grid-rows-12 gap-3.5">
            <div className="row-span-7 min-h-0 grid grid-cols-2 gap-3.5">
              {renderTile(portraits[0], 0.64)}
              {renderTile(portraits[1], 0.64)}
            </div>
            <div className="row-span-5 min-h-0 grid grid-cols-2 gap-3.5">
              {renderTile(landscapes[0], 0.95)}
              {renderTile(landscapes[1], 0.95)}
            </div>
          </div>
        );
      }
      return (
        <div className="w-full h-full min-h-0 grid grid-cols-12 gap-3.5">
          <div className="col-span-7 min-h-0 grid grid-cols-2 gap-3">
            {renderTile(portraits[0], 0.62)}
            {renderTile(portraits[1], 0.62)}
          </div>
          <div className="col-span-5 min-h-0 grid grid-rows-2 gap-3">
            {renderTile(landscapes[0], 1.8)}
            {renderTile(landscapes[1], 1.8)}
          </div>
        </div>
      );
    }

    // 3 竖 + 1 横
    if (portraits.length === 3 && landscapes.length === 1) {
      if (isA4) {
        return (
          <div className="w-full h-full min-h-0 grid grid-rows-12 gap-3.5">
            {renderTile(landscapes[0], 1.78, 'row-span-5')}
            <div className="row-span-7 min-h-0 grid grid-cols-3 gap-3">
              {renderTile(portraits[0], 0.45)}
              {renderTile(portraits[1], 0.45)}
              {renderTile(portraits[2], 0.45)}
            </div>
          </div>
        );
      }
      return (
        <div className="w-full h-full min-h-0 grid grid-cols-12 gap-3.5">
          <div className="col-span-5 min-h-0 grid grid-rows-12 gap-3">
            {renderTile(landscapes[0], 1.85, 'row-span-6')}
            {renderTile(portraits[2], 1.5, 'row-span-6')}
          </div>
          <div className="col-span-7 min-h-0 grid grid-cols-2 gap-3">
            {renderTile(portraits[0], 0.62)}
            {renderTile(portraits[1], 0.62)}
          </div>
        </div>
      );
    }

    // 1 竖 + 3 横
    if (portraits.length === 1 && landscapes.length === 3) {
      if (isA4) {
        return (
          <div className="w-full h-full min-h-0 grid grid-rows-12 gap-3.5">
            {renderTile(landscapes[0], 1.78, 'row-span-5')}
            <div className="row-span-7 min-h-0 grid grid-cols-12 gap-3.5">
              {renderTile(portraits[0], 0.55, 'col-span-5')}
              <div className="col-span-7 min-h-0 grid grid-rows-2 gap-3">
                {renderTile(landscapes[1], 1.52)}
                {renderTile(landscapes[2], 1.52)}
              </div>
            </div>
          </div>
        );
      }
      return (
        <div className="w-full h-full min-h-0 grid grid-cols-12 gap-3.5">
          {renderTile(portraits[0], 0.7, 'col-span-4')}
          <div className="col-span-8 min-h-0 grid grid-rows-2 gap-3">
            {renderTile(landscapes[0], 2.4)}
            <div className="min-h-0 grid grid-cols-2 gap-3">
              {renderTile(landscapes[1], 1.43)}
              {renderTile(landscapes[2], 1.43)}
            </div>
          </div>
        </div>
      );
    }

    // 4 横图/方图
    if (isA4) {
      return (
        <div className="w-full h-full min-h-0 grid grid-cols-2 grid-rows-2 gap-3.5">
          {indexed.map((item) => renderTile(item, 0.8))}
        </div>
      );
    }
    return (
      <div className="w-full h-full min-h-0 flex justify-center">
        <div className="w-[940px] max-w-full h-full min-h-0 grid grid-cols-2 grid-rows-2 gap-3.5">
          {indexed.map((item) => renderTile(item, 1.85))}
        </div>
      </div>
    );
  }

  // === 5~6 张图兜底（主要用于多图网格模式） ===
  return (
    <div
      className={`w-full h-full min-h-0 grid gap-3 ${
        isA4 ? 'grid-cols-2 grid-rows-3' : 'grid-cols-3 grid-rows-2'
      }`}
    >
      {indexed.map((item) => renderTile(item, isA4 ? 1.1 : 1.42))}
    </div>
  );
}

/**
 * 6. 项目详情页：
 * - 标准图文（默认）：单页专注展示「一张完整主视觉大图 + 深度文字与规格」，自动依据主图横/竖调整分栏，绝不挤压次图；
 *   剩余配图自动交由续页 ProjectExtendedGallerySheet 按横竖比例舒展排布。
 * - 主图满出血（Hero Bleed）：全画幅主图 + 底部纯白展签切片。
 * - 多图网格（Gallery Grid）：单页内启用 AdaptiveGalleryGrid 横竖自适应排布。
 */
function ProjectSheet({
  edition,
  page,
  project,
  totalPages,
  aspectRatios,
  onRatioDetected,
}: {
  edition: PdfEdition;
  page: BookPageDescriptor;
  project: UnifiedPortfolioProject;
  totalPages: number;
  aspectRatios: Record<string, number>;
  onRatioDetected: (url: string, ratio: number) => void;
}) {
  const ov = edition.projectOverrides[project.id];
  const layout = ov?.layout ?? 'standard';
  const isA4 = edition.format === 'a4';

  const title = ov?.customTitle?.trim() || project.title;
  const hook = ov?.customHook?.trim() || project.hook;
  const role = ov?.customRole?.trim() || project.role;
  const year = ov?.customYear?.trim() || project.year;
  const location = ov?.customLocation?.trim() || project.location;
  const scale = ov?.customScale?.trim() || project.specs.scale;
  const summary = ov?.customSummary?.trim() || project.whatIDid;

  // 优先使用视频/交互自定义定格图 -> 指定主视觉图 -> 原站默认主图
  const heroSrc =
    ov?.customStillImage?.trim() ||
    ov?.customHeroImage?.trim() ||
    project.heroImage;

  const hiddenSet = new Set(ov?.hiddenImageUrls ?? []);
  const visibleGallery = project.gallery.filter(
    (img) => !hiddenSet.has(img.url) && img.url !== heroSrc
  );

  const effectiveGalleryMode =
    ov?.galleryMode ?? (ov?.includeExtendedGallery ? 'one-page' : 'none');

  const chapterNum = String(page.chapterIndex ?? 1).padStart(2, '0');
  const chapterObj = edition.chapters.find((c) => c.id === page.chapterId);
  const sectionLabel = `${chapterNum} // ${chapterObj?.titleZh ?? project.categoryName} · ${title}`;

  // 交互/视频项目可点击原站跳转链接
  const isInteractive =
    project.sourceType === 'ai-lab' || Boolean(project.videoUrl || project.liveUrl);
  const demoHref =
    project.liveUrl && !project.liveUrl.endsWith('.demo.local')
      ? project.liveUrl
      : `${edition.printOnly.portfolioLiveUrl.replace(/\/$/, '')}/#${
          project.sourceType === 'ai-lab' ? 'ai-lab' : 'spatial'
        }`;

  const LiveDemoOverlay = isInteractive ? (
    <a
      href={demoHref}
      target="_blank"
      rel="noopener noreferrer"
      className="absolute top-2.5 right-2.5 z-10 bg-[#FFFFFF] border border-[#111315]/30 px-2.5 py-1 inline-flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#111315] no-underline hover:bg-[#32F2EC]"
    >
      <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/40 inline-block" />
      <span>LIVE DEMO ↗</span>
    </a>
  ) : null;

  const heroRatio = aspectRatios[heroSrc] ?? getCachedAspect(heroSrc);
  const heroIsPortrait =
    project.orientation === 'portrait' || classifyAspect(heroRatio) === 'portrait';

  // 模式 B：主图满出血（Hero Bleed）
  if (layout === 'hero-bleed') {
    return (
      <SheetChrome
        format={edition.format}
        pageNumber={page.pageNumber}
        totalPages={totalPages}
        sectionLabel={sectionLabel}
        editionMark={edition.cover.editionMark}
      >
        <div className="w-full h-full relative bg-[#111315] overflow-hidden">
          <ImageFrame
            src={heroSrc}
            alt={title}
            fit="cover"
            naturalRatio={heroRatio}
            className="absolute inset-0 w-full h-full"
            imgClassName="object-center"
            onRatioDetected={onRatioDetected}
          />
          {LiveDemoOverlay}

          <div
            className="absolute inset-x-0 bottom-0 h-[55%] pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(17,19,21,0) 0%, rgba(17,19,21,0.68) 100%)',
            }}
          />

          {/* 左下角纯白展签切片 */}
          <div
            className={`absolute left-6 right-6 bottom-6 bg-[#FFFFFF] border border-[#111315]/25 ${
              isA4 ? 'p-6' : 'p-5 grid grid-cols-12 gap-5 items-end'
            }`}
          >
            <div className={isA4 ? 'space-y-2' : 'col-span-7 space-y-2'}>
              <div className="flex items-center gap-2 font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                <span className="bg-[#32F2EC] text-[#111315] px-1.5 py-0.5 font-medium">
                  {chapterNum}
                </span>
                <span>{year}</span>
                <span>·</span>
                <span>{location}</span>
                <span>·</span>
                <span className="truncate">{project.client}</span>
              </div>
              <h2 className="font-serif-sc font-light text-[24px] text-[#111315] leading-snug">
                {title}
              </h2>
              <p className="font-sans-sc text-[11px] leading-[1.58] text-[#4A5056]">
                <CjkText text={hook} />
              </p>
            </div>

            <div
              className={`${
                isA4
                  ? 'mt-3 pt-3 border-t border-[rgba(17,19,21,0.12)] grid grid-cols-2 gap-3'
                  : 'col-span-5 border-l border-[rgba(17,19,21,0.14)] pl-5 space-y-1.5'
              } text-[10px]`}
            >
              <div>
                <span className="font-mono text-[8px] uppercase text-[#4A5056] block">
                  ROLE · 职责
                </span>
                <span className="font-sans-sc text-[#111315]">{role}</span>
              </div>
              <div>
                <span className="font-mono text-[8px] uppercase text-[#4A5056] block">
                  SPECS · 尺度与媒介
                </span>
                <span className="font-sans-sc text-[#111315] line-clamp-2">{scale}</span>
              </div>
            </div>
          </div>
        </div>
      </SheetChrome>
    );
  }

  // 模式 C：多图网格（Gallery Grid — 启用横竖比例自适应排版）
  if (layout === 'gallery-grid') {
    const plates: UnifiedProjectImage[] = [
      { url: heroSrc, caption: title },
      ...visibleGallery.slice(0, isA4 ? 5 : 3),
    ];

    return (
      <SheetChrome
        format={edition.format}
        pageNumber={page.pageNumber}
        totalPages={totalPages}
        sectionLabel={sectionLabel}
        editionMark={edition.cover.editionMark}
      >
        <div className="w-full h-full flex flex-col bg-[#E5E9EC] p-6 gap-4 overflow-hidden">
          <div className="bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] px-4 py-3 flex items-center justify-between gap-6 shrink-0">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                <span>{year}</span>
                <span>·</span>
                <span>{location}</span>
                <span>·</span>
                <span className="truncate">{project.client}</span>
              </div>
              <h2 className="font-serif-sc font-light text-[20px] text-[#111315] truncate mt-0.5">
                {title}
              </h2>
            </div>
            <p className="font-sans-sc text-[10.5px] text-[#4A5056] max-w-[420px] line-clamp-2 leading-[1.55]">
              <CjkText text={hook} />
            </p>
          </div>

          <div className="flex-1 min-h-0 overflow-hidden">
            <AdaptiveGalleryGrid
              images={plates}
              aspectRatios={aspectRatios}
              format={edition.format}
              projectTitle={title}
              onRatioDetected={onRatioDetected}
              firstPlateOverlay={LiveDemoOverlay}
            />
          </div>
        </div>
      </SheetChrome>
    );
  }

  // 模式 A（默认）：标准图文 — 单页专注「一张完整主视觉大图 + 完整策展文字」
  if (isA4) {
    // A4 竖图主视觉：上部左右分栏（左 7 列高竖图 + 右 5 列纯白展签标题与规格），下部深度阐述
    if (heroIsPortrait) {
      return (
        <SheetChrome
          format={edition.format}
          pageNumber={page.pageNumber}
          totalPages={totalPages}
          sectionLabel={sectionLabel}
          editionMark={edition.cover.editionMark}
        >
          <div className="w-full h-full flex flex-col bg-[#E5E9EC] p-7 gap-4 overflow-hidden">
            <div className="h-[56%] shrink-0 min-h-0 grid grid-cols-12 gap-4">
              <div className="col-span-7 relative min-h-0 border border-[rgba(17,19,21,0.18)] bg-[#EEF1F3] overflow-hidden">
                <ImageFrame
                  src={heroSrc}
                  alt={title}
                  slotAspect={0.74}
                  naturalRatio={heroRatio}
                  onRatioDetected={onRatioDetected}
                />
                {LiveDemoOverlay}
              </div>

              <div className="col-span-5 min-h-0 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] p-5 flex flex-col justify-between overflow-hidden">
                <div className="space-y-3">
                  <div className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056] border-b border-[rgba(17,19,21,0.12)] pb-2">
                    {year} · {location}
                    <div className="truncate mt-0.5 text-[#111315]/70">{project.client}</div>
                  </div>
                  <h2 className="font-serif-sc font-light text-[22px] text-[#111315] leading-[1.28]">
                    {title}
                  </h2>
                  <p className="font-sans-sc text-[11px] leading-[1.6] text-[#111315]/82">
                    <CjkText text={hook} />
                  </p>
                </div>

                <div className="pt-3 border-t border-[rgba(17,19,21,0.12)] space-y-2 text-[10px]">
                  <div>
                    <div className="font-mono text-[8px] uppercase text-[#4A5056]">
                      ROLE · 个人角色
                    </div>
                    <div className="font-sans-sc text-[#111315] leading-snug mt-0.5">
                      {role}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[8px] uppercase text-[#4A5056]">
                      SPECS · 尺度与媒介
                    </div>
                    <div className="font-sans-sc text-[#111315] leading-snug mt-0.5">
                      {scale}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 min-h-0 border border-[rgba(17,19,21,0.14)] bg-[#EEF1F3] p-5 grid grid-cols-2 gap-5 overflow-hidden">
              <div className="min-h-0 space-y-1.5">
                <div className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                  EXECUTION // 设计与落地
                </div>
                <p className="font-sans-sc text-[11px] leading-[1.66] text-[#111315]/82 line-clamp-9">
                  <CjkText text={summary} />
                </p>
              </div>
              <div className="min-h-0 border-l border-[rgba(17,19,21,0.12)] pl-5 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                    OUTCOME // 项目成果
                  </div>
                  <p className="font-sans-sc text-[11px] leading-[1.66] text-[#4A5056] line-clamp-7">
                    <CjkText text={project.outcome || project.background} />
                  </p>
                </div>
                {visibleGallery.length > 0 && effectiveGalleryMode !== 'none' && (
                  <div className="pt-2 border-t border-[rgba(17,19,21,0.12)] font-mono text-[8.5px] text-[#4A5056] flex items-center justify-between">
                    <span>FOLLOWING PLATES</span>
                    <span className="text-[#111315]">
                      → 续页附 {visibleGallery.length} 张现场图集
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </SheetChrome>
      );
    }

    // A4 横图/方图主视觉：上部 50% 完整大图 + 中部展签 + 下部双栏深度阐述
    return (
      <SheetChrome
        format={edition.format}
        pageNumber={page.pageNumber}
        totalPages={totalPages}
        sectionLabel={sectionLabel}
        editionMark={edition.cover.editionMark}
      >
        <div className="w-full h-full flex flex-col bg-[#E5E9EC] p-7 gap-4 overflow-hidden">
          <div className="h-[50%] shrink-0 min-h-0 relative border border-[rgba(17,19,21,0.18)] bg-[#EEF1F3] overflow-hidden">
            <ImageFrame
              src={heroSrc}
              alt={title}
              slotAspect={1.48}
              naturalRatio={heroRatio}
              onRatioDetected={onRatioDetected}
            />
            {LiveDemoOverlay}
          </div>

          <div className="bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] p-4 grid grid-cols-12 gap-4 shrink-0">
            <div className="col-span-7 space-y-1.5">
              <div className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                {year} · {location} · {project.client}
              </div>
              <h2 className="font-serif-sc font-light text-[22px] text-[#111315] leading-snug">
                {title}
              </h2>
              <p className="font-sans-sc text-[11px] leading-[1.58] text-[#111315]/82">
                <CjkText text={hook} />
              </p>
            </div>
            <div className="col-span-5 border-l border-[rgba(17,19,21,0.12)] pl-4 space-y-2 text-[10px]">
              <div>
                <div className="font-mono text-[8px] uppercase text-[#4A5056]">
                  ROLE · 个人角色
                </div>
                <div className="font-sans-sc text-[#111315] leading-snug mt-0.5">{role}</div>
              </div>
              <div>
                <div className="font-mono text-[8px] uppercase text-[#4A5056]">
                  SPECS · 尺度与媒介
                </div>
                <div className="font-sans-sc text-[#111315] leading-snug mt-0.5">{scale}</div>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 border border-[rgba(17,19,21,0.14)] bg-[#EEF1F3] p-4 grid grid-cols-2 gap-5 overflow-hidden">
            <div className="min-h-0 space-y-1.5">
              <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-[#4A5056]">
                EXECUTION // 设计与落地
              </div>
              <p className="font-sans-sc text-[10.8px] leading-[1.62] text-[#111315]/82 line-clamp-7">
                <CjkText text={summary} />
              </p>
            </div>
            <div className="min-h-0 border-l border-[rgba(17,19,21,0.12)] pl-5 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-[#4A5056]">
                  OUTCOME // 项目成果
                </div>
                <p className="font-sans-sc text-[10.8px] leading-[1.62] text-[#4A5056] line-clamp-5">
                  <CjkText text={project.outcome || project.background} />
                </p>
              </div>
              {visibleGallery.length > 0 && effectiveGalleryMode !== 'none' && (
                <div className="pt-2 border-t border-[rgba(17,19,21,0.12)] font-mono text-[8.5px] text-[#4A5056] flex items-center justify-between">
                  <span>FOLLOWING PLATES</span>
                  <span className="text-[#111315]">
                    → 续页附 {visibleGallery.length} 张现场图集
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </SheetChrome>
    );
  }

  // 16:9 横屏屏阅版标准图文：根据主图是竖图还是横图，自动分配 7:5 或 5:7 黄金分栏，确保主图 100% 完整舒展
  const textColClass = heroIsPortrait ? 'col-span-7' : 'col-span-5';
  const heroColClass = heroIsPortrait ? 'col-span-5' : 'col-span-7';
  const heroSlotAspect = heroIsPortrait ? 0.78 : 1.28;

  return (
    <SheetChrome
      format={edition.format}
      pageNumber={page.pageNumber}
      totalPages={totalPages}
      sectionLabel={sectionLabel}
      editionMark={edition.cover.editionMark}
    >
      <div className="w-full h-full min-h-0 grid grid-cols-12 bg-[#E5E9EC] overflow-hidden">
        {/* 左栏：纯白展签标题 + 策展论述 + 元数据 */}
        <div
          className={`${textColClass} min-h-0 overflow-hidden border-r border-[rgba(17,19,21,0.14)] p-6 flex flex-col justify-between bg-[#EEF1F3]`}
        >
          <div className="space-y-3 min-h-0">
            <div className="flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056] border-b border-[rgba(17,19,21,0.14)] pb-2">
              <span>
                {year} · {location}
              </span>
              <span className="truncate max-w-[210px]">{project.client}</span>
            </div>

            <h2 className="font-serif-sc font-light text-[23px] text-[#111315] leading-[1.24]">
              {title}
            </h2>

            <p className="font-sans-sc text-[11px] leading-[1.6] text-[#111315]/88 bg-[#FFFFFF] border border-[rgba(17,19,21,0.14)] p-3">
              <CjkText text={hook} />
            </p>

            <div className="space-y-2.5 pt-1">
              <div>
                <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-[#4A5056] mb-1">
                  PROCESS // 设计与执行
                </div>
                <p className="font-sans-sc text-[10.8px] leading-[1.6] text-[#4A5056] line-clamp-6">
                  <CjkText text={summary} />
                </p>
              </div>
              {project.outcome && (
                <div className="pt-2 border-t border-[rgba(17,19,21,0.12)]">
                  <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-[#4A5056] mb-1">
                    OUTCOME // 落地结果
                  </div>
                  <p className="font-sans-sc text-[10.6px] leading-[1.58] text-[#4A5056] line-clamp-4">
                    <CjkText text={project.outcome} />
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2.5 border-t border-[rgba(17,19,21,0.14)] space-y-1.5 text-[9.5px] shrink-0">
            <div className="flex items-start justify-between gap-3">
              <span className="font-mono text-[8px] uppercase text-[#4A5056] shrink-0">ROLE</span>
              <span className="font-sans-sc text-[#111315] text-right line-clamp-1">{role}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="font-mono text-[8px] uppercase text-[#4A5056] shrink-0">SPECS</span>
              <span className="font-sans-sc text-[#111315] text-right line-clamp-1">{scale}</span>
            </div>
            {visibleGallery.length > 0 && effectiveGalleryMode !== 'none' && (
              <div className="pt-1.5 mt-1 border-t border-[rgba(17,19,21,0.1)] flex items-center justify-between font-mono text-[8px] text-[#4A5056]">
                <span>ADDITIONAL PLATES</span>
                <span className="text-[#111315]">
                  → 续页附 {visibleGallery.length} 张现场细节图
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 右栏：单一完整高清主视觉画幅（绝不塞入次图导致裁切或溢出） */}
        <div
          className={`${heroColClass} min-h-0 h-full overflow-hidden p-5 bg-[#DCE2E6]/60 flex flex-col`}
        >
          <div className="relative flex-1 min-h-0 border border-[rgba(17,19,21,0.18)] bg-[#EEF1F3] overflow-hidden">
            <ImageFrame
              src={heroSrc}
              alt={title}
              slotAspect={heroSlotAspect}
              naturalRatio={heroRatio}
              onRatioDetected={onRatioDetected}
            />
            {LiveDemoOverlay}
            <div className="absolute bottom-2.5 left-2.5 bg-[#FFFFFF]/92 border border-[rgba(17,19,21,0.16)] px-2 py-0.5 font-mono text-[8px] tracking-[0.08em] text-[#111315] pointer-events-none">
              HERO PLATE · 01
            </div>
          </div>
        </div>
      </div>
    </SheetChrome>
  );
}

/**
 * 6b. 项目独立配图续页（按横图/竖图真实比例自动匹配最优画册网格，完整呈现全部细节配图）
 */
function ProjectExtendedGallerySheet({
  edition,
  page,
  project,
  totalPages,
  aspectRatios,
  onRatioDetected,
}: {
  edition: PdfEdition;
  page: BookPageDescriptor;
  project: UnifiedPortfolioProject;
  totalPages: number;
  aspectRatios: Record<string, number>;
  onRatioDetected: (url: string, ratio: number) => void;
}) {
  const ov = edition.projectOverrides[project.id];
  const title = ov?.customTitle?.trim() || project.title;
  const heroSrc =
    ov?.customStillImage?.trim() ||
    ov?.customHeroImage?.trim() ||
    project.heroImage;
  const hiddenSet = new Set(ov?.hiddenImageUrls ?? []);

  const galleryMap = new Map(project.gallery.map((g) => [g.url, g]));
  const remaining: UnifiedProjectImage[] =
    page.galleryUrls && page.galleryUrls.length > 0
      ? page.galleryUrls.map(
          (url) => galleryMap.get(url) ?? { url, caption: title }
        )
      : project.gallery
          .filter((img) => !hiddenSet.has(img.url) && img.url !== heroSrc)
          .slice(0, 4);

  const currentSheetIdx = page.galleryPageIndex ?? 1;
  const sheetIndexStr =
    page.galleryPageTotal && page.galleryPageTotal > 1
      ? `SHEET ${String(currentSheetIdx).padStart(2, '0')} / ${String(
          page.galleryPageTotal
        ).padStart(2, '0')}`
      : 'ADDITIONAL ARCHIVE PLATES';

  const plateOffset = 1 + Math.max(0, currentSheetIdx - 1) * 4;

  return (
    <SheetChrome
      format={edition.format}
      pageNumber={page.pageNumber}
      totalPages={totalPages}
      sectionLabel={`EXTENDED PLATES // ${title} · 实景细节图集`}
      editionMark={edition.cover.editionMark}
    >
      <div className="w-full h-full bg-[#E5E9EC] p-6 flex flex-col gap-3.5 overflow-hidden">
        <div className="shrink-0 flex items-baseline justify-between border-b border-[rgba(17,19,21,0.16)] pb-2">
          <h3 className="font-serif-sc font-light text-[18px] text-[#111315] truncate min-w-0">
            {title} · 现场细节记录
          </h3>
          <span className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056] shrink-0 ml-3">
            {sheetIndexStr}
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          <AdaptiveGalleryGrid
            images={remaining}
            aspectRatios={aspectRatios}
            format={edition.format}
            projectTitle={title}
            onRatioDetected={onRatioDetected}
            plateNumberOffset={plateOffset}
          />
        </div>
      </div>
    </SheetChrome>
  );
}

/**
 * 7. 封底联络页（Colophon + 纯前端清晰矢量 SVG 二维码直达原站）
 */
function ColophonSheet({
  edition,
  pageNumber,
  totalPages,
}: {
  edition: PdfEdition;
  pageNumber: number;
  totalPages: number;
}) {
  const { printOnly, format } = edition;
  const isA4 = format === 'a4';
  const liveUrl =
    printOnly.portfolioLiveUrl.trim() || 'https://potfolio-chinese-verse.vercel.app/';

  return (
    <SheetChrome
      format={format}
      pageNumber={pageNumber}
      totalPages={totalPages}
      sectionLabel="COLOPHON // CONTACT & LIVE PORTFOLIO ARCHIVE · 封底联络"
      editionMark={edition.cover.editionMark}
    >
      <div className="w-full h-full bg-[#E5E9EC] monograph-grid-light p-9 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] px-3 py-1.5 font-sans-sc text-[11px] text-[#111315]">
            <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 inline-block" />
            <span>{printOnly.city}</span>
          </div>
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#4A5056]">
            {edition.name}
          </span>
        </div>

        <div
          className={`my-auto grid gap-8 items-end ${
            isA4 ? 'grid-cols-1' : 'grid-cols-12'
          }`}
        >
          <div className={isA4 ? 'space-y-5' : 'col-span-7 space-y-5'}>
            <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#4A5056]">
              THANK YOU FOR READING · 感谢阅览
            </div>
            <h2
              className={`font-serif-sc font-extralight text-[#111315] leading-[1.2] ${
                isA4 ? 'text-[44px]' : 'text-[42px]'
              }`}
            >
              一起造点有意思的东西。
            </h2>
            <p className="font-sans-sc text-[12px] leading-[1.65] text-[#4A5056] max-w-[480px]">
              <CjkText text="欢迎探讨空间设计总监、商业地标与品牌展陈统筹、或空间与 AI 工具的跨界合作。扫描右侧二维码或点击下方链接，可浏览完整动态交互版作品集与全部高清现场图集。" />
            </p>

            {/* 联系信息表格 */}
            <div className="grid grid-cols-2 border border-[rgba(17,19,21,0.16)] bg-[#FFFFFF] divide-x divide-[rgba(17,19,21,0.14)]">
              <div className="p-3.5 space-y-1">
                <div className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                  EMAIL · 邮箱
                </div>
                <a
                  href={`mailto:${printOnly.privateEmail || SITE_ABOUT_SNAPSHOT.defaultContact.email}`}
                  className="font-mono text-[11.5px] text-[#111315] no-underline block break-all"
                >
                  {printOnly.privateEmail || SITE_ABOUT_SNAPSHOT.defaultContact.email}
                </a>
                {printOnly.privatePhone.trim() && (
                  <div className="font-mono text-[10.5px] text-[#111315] pt-1">
                    TEL · {printOnly.privatePhone}
                  </div>
                )}
              </div>
              <div className="p-3.5 space-y-1">
                <div className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                  WECHAT · 微信
                </div>
                <div className="font-mono text-[11.5px] text-[#111315]">
                  {printOnly.privateWechat || SITE_ABOUT_SNAPSHOT.defaultContact.wechatId}
                </div>
                <div className="font-sans-sc text-[10px] text-[#4A5056] pt-1">
                  添加时欢迎备注来意
                </div>
              </div>
            </div>
          </div>

          {/* 纯前端矢量 SVG 二维码展签 */}
          <div className={isA4 ? 'flex justify-start' : 'col-span-5 flex justify-end'}>
            <div className="bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] p-4 w-[250px] space-y-3">
              <div className="flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#4A5056] border-b border-[rgba(17,19,21,0.12)] pb-2">
                <span>LIVE INTERACTIVE SITE</span>
                <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 inline-block" />
              </div>

              <div className="flex justify-center py-1">
                <QrCodeSvg value={liveUrl} size={132} />
              </div>

              <div className="space-y-1 pt-2 border-t border-[rgba(17,19,21,0.12)]">
                <div className="font-sans-sc text-[10.5px] text-[#111315]">
                  扫码浏览在线动态作品集
                </div>
                <a
                  href={liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[8.5px] text-[#4A5056] break-all block underline"
                >
                  {liveUrl}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[rgba(17,19,21,0.14)] flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#4A5056]">
          <span>© 2026 LI CHENSHU · 李晨澍</span>
          <span>TYPESET IN NOTO SERIF SC · NOTO SANS SC · JETBRAINS MONO</span>
        </div>
      </div>
    </SheetChrome>
  );
}

export function PdfBookRenderer({
  edition,
  pages,
  indexGroups,
  catalogMap,
  aspectRatios,
  mode,
  previewScale = 0.65,
  selectedPageKey,
  onSelectPage,
  onlyPageKey,
}: PdfBookRendererProps) {
  const [detectedRatios, setDetectedRatios] = useState<Record<string, number>>({});
  const dims = PAGE_DIMENSIONS[edition.format];
  const totalPages = pages.length;

  const mergedRatios = useMemo(
    () => ({ ...(aspectRatios ?? {}), ...detectedRatios }),
    [aspectRatios, detectedRatios]
  );

  const handleRatioDetected = useCallback((url: string, ratio: number) => {
    setDetectedRatios((prev) => {
      if (prev[url] !== undefined && Math.abs(prev[url] - ratio) < 0.01) return prev;
      return { ...prev, [url]: ratio };
    });
  }, []);

  const targetPages = onlyPageKey
    ? pages.filter((p) => p.key === onlyPageKey)
    : pages;

  const renderPageInner = (page: BookPageDescriptor) => {
    switch (page.kind) {
      case 'cover':
        return <CoverSheet edition={edition} totalPages={totalPages} />;
      case 'about':
        return (
          <AboutSheet
            edition={edition}
            pageNumber={page.pageNumber}
            totalPages={totalPages}
          />
        );
      case 'cv':
        return (
          <PrintCvSheet
            edition={edition}
            pageNumber={page.pageNumber}
            totalPages={totalPages}
          />
        );
      case 'index':
        return (
          <IndexSheet
            edition={edition}
            page={page}
            indexGroups={indexGroups}
            totalPages={totalPages}
          />
        );
      case 'chapter': {
        const grp = indexGroups.find((g) => g.chapterId === page.chapterId);
        return (
          <ChapterDividerSheet
            edition={edition}
            page={page}
            totalPages={totalPages}
            projectCount={grp?.projects.length ?? 0}
          />
        );
      }
      case 'project': {
        const proj = page.projectId ? catalogMap.get(page.projectId) : undefined;
        if (!proj) return null;
        return (
          <ProjectSheet
            edition={edition}
            page={page}
            project={proj}
            totalPages={totalPages}
            aspectRatios={mergedRatios}
            onRatioDetected={handleRatioDetected}
          />
        );
      }
      case 'project-gallery': {
        const proj = page.projectId ? catalogMap.get(page.projectId) : undefined;
        if (!proj) return null;
        return (
          <ProjectExtendedGallerySheet
            edition={edition}
            page={page}
            project={proj}
            totalPages={totalPages}
            aspectRatios={mergedRatios}
            onRatioDetected={handleRatioDetected}
          />
        );
      }
      case 'colophon':
        return (
          <ColophonSheet
            edition={edition}
            pageNumber={page.pageNumber}
            totalPages={totalPages}
          />
        );
      default:
        return null;
    }
  };

  if (mode === 'print') {
    return (
      <>
        {targetPages.map((page) => (
          <article
            key={page.key}
            className="pdf-book-sheet"
            style={{
              width: `${dims.widthMm}mm`,
              height: `${dims.heightMm}mm`,
            }}
          >
            <div className="w-full h-full">
              {renderPageInner(page)}
            </div>
          </article>
        ))}
      </>
    );
  }

  // Preview mode: crisp scaled WYSIWYG sheets
  return (
    <>
      {targetPages.map((page) => {
        const isSelected = selectedPageKey === page.key;
        const scaledW = Math.round(dims.widthPx * previewScale);
        const scaledH = Math.round(dims.heightPx * previewScale);

        return (
          <div
            key={page.key}
            id={`pdf-preview-sheet-${page.key}`}
            onClick={() => onSelectPage?.(page)}
            className={`group relative cursor-pointer transition-colors ${
              isSelected
                ? 'ring-2 ring-[#32F2EC] outline outline-1 outline-[#111315]'
                : 'outline outline-1 outline-[rgba(17,19,21,0.22)] hover:outline-[#111315]'
            }`}
            style={{
              width: `${scaledW}px`,
              height: `${scaledH}px`,
              flexShrink: 0,
            }}
          >
            <div
              className="pdf-book-sheet pointer-events-none"
              style={{
                width: `${dims.widthPx}px`,
                height: `${dims.heightPx}px`,
                transform: `scale(${previewScale})`,
                transformOrigin: 'top left',
              }}
            >
              {renderPageInner(page)}
            </div>
          </div>
        );
      })}
    </>
  );
}
