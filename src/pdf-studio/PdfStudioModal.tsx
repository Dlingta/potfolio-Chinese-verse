import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Grid,
  Image as ImageIcon,
  Layers,
  Lock,
  Plus,
  Printer,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  X,
  Edit3,
  BookOpen,
} from 'lucide-react';
import { PAGE_DIMENSIONS, PdfBookRenderer } from './PdfBookRenderer';
import { usePortfolioData } from './usePortfolioData';
import { classifyAspect } from './imageAspect';
import {
  BookPageDescriptor,
  CoverLayoutStyle,
  PdfChapterConfig,
  PdfPageFormat,
  ProjectGalleryMode,
  ProjectSpreadLayout,
} from './types';

interface PdfStudioModalProps {
  onClose: () => void;
}

type InspectorTab = 'cover' | 'print-only' | 'project';
type CanvasViewMode = 'continuous' | 'flatplan';

const PRINT_TIP_DISMISSED_KEY = 'li-chenshu-pdf-print-tip-seen-v1';

export function PdfStudioModal({ onClose }: PdfStudioModalProps) {
  const {
    catalog,
    catalogMap,
    aspectRatios,
    editions,
    activeEdition,
    bookPlan,
    setActiveEditionId,
    updateActiveEdition,
    createEdition,
    duplicateActiveEdition,
    renameActiveEdition,
    deleteActiveEdition,
  } = usePortfolioData();

  const [viewMode, setViewMode] = useState<CanvasViewMode>('continuous');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('cover');
  const [selectedPageKey, setSelectedPageKey] = useState<string | null>('cover');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    () => catalog[0]?.id ?? null
  );
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);

  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit');
  const [containerWidth, setContainerWidth] = useState(760);
  const centerScrollRef = useRef<HTMLDivElement | null>(null);
  const printRootRef = useRef<HTMLDivElement | null>(null);

  // 版本重命名 / 新建内联态
  const [editingEditionName, setEditingEditionName] = useState(false);
  const [editionNameDraft, setEditionNameDraft] = useState('');

  // 打印前一次性引导提示 & 导出准备态
  const [showPrintTip, setShowPrintTip] = useState(false);
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [printStatusText, setPrintStatusText] = useState<string | null>(null);

  // 锁定底层原网站滚动，关闭后完全恢复原滚动位置与动效
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // ESC 快捷键关闭装帧台
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showPrintTip && !editingEditionName) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, showPrintTip, editingEditionName]);

  // 监听中栏宽度以自适应缩放画幅
  useEffect(() => {
    const el = centerScrollRef.current;
    if (!el) return;
    const measure = () => setContainerWidth(Math.max(360, el.clientWidth - 64));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 动态注入 @page 画幅规格与打印 CSS 变量
  useEffect(() => {
    const dims = PAGE_DIMENSIONS[activeEdition.format];
    const styleId = 'pdf-studio-dynamic-page';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      :root {
        --pdf-page-width: ${dims.widthMm}mm;
        --pdf-page-height: ${dims.heightMm}mm;
      }
      @page {
        size: ${dims.widthMm}mm ${dims.heightMm}mm;
        margin: 0;
      }
    `;
    return () => {
      styleEl?.remove();
    };
  }, [activeEdition.format]);

  const dims = PAGE_DIMENSIONS[activeEdition.format];

  const previewScale = useMemo(() => {
    if (zoomMode !== 'fit') return zoomMode;
    const targetScale = containerWidth / dims.widthPx;
    return Math.min(0.88, Math.max(0.32, targetScale));
  }, [zoomMode, containerWidth, dims.widthPx]);

  const flatplanScale = useMemo(() => {
    const colWidth = Math.max(180, Math.min(260, (containerWidth - 48) / 3));
    return colWidth / dims.widthPx;
  }, [containerWidth, dims.widthPx]);

  // 点击大纲或画幅页面，联动右栏面板与滚动定位
  const focusPage = useCallback(
    (page: BookPageDescriptor) => {
      setSelectedPageKey(page.key);
      if (page.kind === 'cover') {
        setInspectorTab('cover');
        setSelectedChapterId(null);
      } else if (page.kind === 'about' || page.kind === 'cv' || page.kind === 'colophon') {
        setInspectorTab('print-only');
        setSelectedChapterId(null);
      } else if (page.kind === 'chapter' && page.chapterId) {
        setInspectorTab('project');
        setSelectedChapterId(page.chapterId);
      } else if (page.projectId) {
        setInspectorTab('project');
        setSelectedProjectId(page.projectId);
        setSelectedChapterId(null);
      }

      if (viewMode === 'continuous') {
        requestAnimationFrame(() => {
          const sheetEl = document.getElementById(`pdf-preview-sheet-${page.key}`);
          sheetEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      }
    },
    [viewMode]
  );

  // 真矢量打印管线：等待字体就绪 + 全部图片解码完成 -> 触发原生 window.print()
  const executeVectorPrint = useCallback(async () => {
    setShowPrintTip(false);
    setIsPreparingPrint(true);
    setPrintStatusText('正在等待中英文字体与高清图片加载就绪…');

    const prevTitle = document.title;
    const safeName = activeEdition.name.replace(/[\\/:*?"<>|]/g, '-');
    document.title = `李晨澍作品集_${safeName}`;
    document.body.classList.add('pdf-studio-printing');

    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      // 等待打印容器内全部图片加载与解码（设单图超时保护，绝不卡死）
      const container = printRootRef.current;
      if (container) {
        const imgs = Array.from(container.querySelectorAll('img'));
        setPrintStatusText(`正在校验 ${imgs.length} 张作品高清图…`);
        await Promise.all(
          imgs.map(
            (img) =>
              new Promise<void>((resolve) => {
                if (img.complete && img.naturalWidth > 0) {
                  if (typeof img.decode === 'function') {
                    img.decode().then(resolve).catch(resolve);
                  } else {
                    resolve();
                  }
                  return;
                }
                const timer = window.setTimeout(resolve, 4500);
                const done = () => {
                  window.clearTimeout(timer);
                  resolve();
                };
                img.addEventListener('load', done, { once: true });
                img.addEventListener('error', done, { once: true });
              })
          )
        );
      }

      // 给浏览器一帧完成排版绘制
      await new Promise<void>((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r()))
      );

      setIsPreparingPrint(false);
      setPrintStatusText(null);

      const cleanup = () => {
        document.body.classList.remove('pdf-studio-printing');
        document.title = prevTitle;
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);

      window.print();

      // 某些浏览器关闭弹窗未触发 afterprint 时的安全兜底
      window.setTimeout(() => {
        document.body.classList.remove('pdf-studio-printing');
        document.title = prevTitle;
      }, 1500);
    } catch {
      document.body.classList.remove('pdf-studio-printing');
      document.title = prevTitle;
      setIsPreparingPrint(false);
      setPrintStatusText(null);
    }
  }, [activeEdition.name]);

  const handleExportClick = () => {
    try {
      const seen = window.localStorage.getItem(PRINT_TIP_DISMISSED_KEY);
      if (!seen) {
        setShowPrintTip(true);
        return;
      }
    } catch {
      // ignore storage errors
    }
    executeVectorPrint();
  };

  // === 章节与项目操作 ===
  const toggleProjectEnabled = (projectId: string) => {
    updateActiveEdition((ed) => {
      const prev = ed.projectOverrides[projectId] ?? {
        enabled: false,
        layout: 'standard' as ProjectSpreadLayout,
        hiddenImageUrls: [],
      };
      return {
        ...ed,
        projectOverrides: {
          ...ed.projectOverrides,
          [projectId]: { ...prev, enabled: !prev.enabled },
        },
      };
    });
  };

  const moveChapter = (chapterIndex: number, dir: -1 | 1) => {
    updateActiveEdition((ed) => {
      const target = chapterIndex + dir;
      if (target < 0 || target >= ed.chapters.length) return ed;
      const next = [...ed.chapters];
      [next[chapterIndex], next[target]] = [next[target], next[chapterIndex]];
      return { ...ed, chapters: next };
    });
  };

  const moveProjectInChapter = (chapterId: string, projIndex: number, dir: -1 | 1) => {
    updateActiveEdition((ed) => {
      const chapters = ed.chapters.map((ch) => {
        if (ch.id !== chapterId) return ch;
        const target = projIndex + dir;
        if (target < 0 || target >= ch.projectIds.length) return ch;
        const nextIds = [...ch.projectIds];
        [nextIds[projIndex], nextIds[target]] = [nextIds[target], nextIds[projIndex]];
        return { ...ch, projectIds: nextIds };
      });
      return { ...ed, chapters };
    });
  };

  const moveProjectToChapter = (projectId: string, targetChapterId: string) => {
    updateActiveEdition((ed) => {
      const chapters = ed.chapters.map((ch) => {
        const without = ch.projectIds.filter((id) => id !== projectId);
        if (ch.id === targetChapterId) {
          return { ...ch, enabled: true, projectIds: [...without, projectId] };
        }
        return { ...ch, projectIds: without };
      });
      return { ...ed, chapters };
    });
  };

  const updateProjectOverride = (
    projectId: string,
    patch: Partial<(typeof activeEdition.projectOverrides)[string]>
  ) => {
    updateActiveEdition((ed) => {
      const prev = ed.projectOverrides[projectId] ?? {
        enabled: true,
        layout: 'standard' as ProjectSpreadLayout,
        hiddenImageUrls: [],
      };
      return {
        ...ed,
        projectOverrides: {
          ...ed.projectOverrides,
          [projectId]: { ...prev, ...patch },
        },
      };
    });
  };

  const updateChapter = (chapterId: string, patch: Partial<PdfChapterConfig>) => {
    updateActiveEdition((ed) => ({
      ...ed,
      chapters: ed.chapters.map((ch) =>
        ch.id === chapterId ? { ...ch, ...patch } : ch
      ),
    }));
  };

  // 上传本地静态图（用于封面主图或视频/交互项目定格图，转 Data URL 存入本地）
  const handleLocalImageUpload = (
    file: File | undefined,
    onDone: (dataUrl: string) => void
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onDone(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // 若项目配置了 videoUrl，自动从视频抓取一帧作为纸面定格图
  const captureVideoFrame = (videoUrl: string, onDone: (dataUrl: string) => void) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.src = videoUrl;
    video.currentTime = 0.5;
    video.onloadeddata = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          onDone(canvas.toDataURL('image/jpeg', 0.9));
        }
      } catch {
        // Ignore CORS-tainted canvas error gracefully
      }
    };
  };

  const activeProject = selectedProjectId ? catalogMap.get(selectedProjectId) : undefined;
  const activeProjectOverride = activeProject
    ? activeEdition.projectOverrides[activeProject.id] ?? {
        enabled: false,
        layout: 'standard' as ProjectSpreadLayout,
        hiddenImageUrls: [],
      }
    : undefined;
  const activeProjectChapter = activeProject
    ? activeEdition.chapters.find((c) => c.projectIds.includes(activeProject.id))
    : undefined;
  const activeChapterObj = selectedChapterId
    ? activeEdition.chapters.find((c) => c.id === selectedChapterId)
    : undefined;

  const selectedWorksCount = Object.values(activeEdition.projectOverrides).filter(
    (o) => o.enabled
  ).length;

  return (
    <>
      {/* ====================================================================
          三栏式 PDF 装帧工作台全屏覆层（严格零圆角、1px 细线、冷银灰 + 荧光青）
          ==================================================================== */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="多版本求职 PDF 作品集装帧工作台"
        className="pdf-studio-chrome fixed inset-0 z-[100] bg-[#E5E9EC] text-[#111315] flex flex-col select-none"
      >
        {/* 顶部工具栏 */}
        <header className="h-[52px] shrink-0 bg-[#E5E9EC] border-b border-[rgba(17,19,21,0.18)] px-4 flex items-center justify-between gap-3 overflow-x-auto">
          {/* 左侧：工作室标与版本切换器 */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 pr-3 border-r border-[rgba(17,19,21,0.16)]">
              <span className="w-2.5 h-2.5 bg-[#32F2EC] border border-[#111315]/40 shrink-0" />
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] font-medium text-[#111315] whitespace-nowrap">
                PDF STUDIO
              </span>
            </div>

            {editingEditionName ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  renameActiveEdition(editionNameDraft);
                  setEditingEditionName(false);
                }}
                className="flex items-center gap-1"
              >
                <input
                  type="text"
                  value={editionNameDraft}
                  onChange={(e) => setEditionNameDraft(e.target.value)}
                  autoFocus
                  className="h-7 px-2 bg-[#FFFFFF] border border-[#111315] font-sans-sc text-[12px] text-[#111315] w-48 focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-7 px-2 bg-[#32F2EC] border border-[#111315] text-[#111315] cursor-pointer"
                  aria-label="确认重命名"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingEditionName(false)}
                  className="h-7 px-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] text-[#4A5056] cursor-pointer"
                  aria-label="取消"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-1">
                <select
                  value={activeEdition.id}
                  onChange={(e) => setActiveEditionId(e.target.value)}
                  aria-label="切换求职 PDF 版本"
                  className="h-8 px-2.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.22)] font-sans-sc text-[12px] text-[#111315] max-w-[210px] cursor-pointer focus:outline-none focus:border-[#111315]"
                >
                  {editions.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  title="新建空白投递版"
                  onClick={() => createEdition(`投递定制版 ${editions.length + 1}`)}
                  className="h-8 w-8 flex items-center justify-center bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] hover:border-[#111315] text-[#111315] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="复制当前版本"
                  onClick={duplicateActiveEdition}
                  className="h-8 w-8 flex items-center justify-center bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] hover:border-[#111315] text-[#111315] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="重命名当前版本"
                  onClick={() => {
                    setEditionNameDraft(activeEdition.name);
                    setEditingEditionName(true);
                  }}
                  className="h-8 w-8 flex items-center justify-center bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] hover:border-[#111315] text-[#111315] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                {editions.length > 1 && (
                  <button
                    type="button"
                    title="删除当前版本"
                    onClick={deleteActiveEdition}
                    className="h-8 w-8 flex items-center justify-center bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] hover:border-[#111315] text-[#4A5056] hover:text-[#111315] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 中央：画幅切换 + 视图切换 */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex border border-[rgba(17,19,21,0.2)] bg-[#EEF1F3]">
              {(['16:9', 'a4'] as PdfPageFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() =>
                    updateActiveEdition((ed) => ({ ...ed, format: fmt }))
                  }
                  className={`h-8 px-2.5 font-mono text-[10.5px] whitespace-nowrap transition-colors cursor-pointer ${
                    activeEdition.format === fmt
                      ? 'bg-[#111315] text-[#FFFFFF]'
                      : 'text-[#4A5056] hover:text-[#111315]'
                  }`}
                >
                  {fmt === '16:9' ? '16:9 屏阅' : 'A4 画册'}
                </button>
              ))}
            </div>

            <div className="flex border border-[rgba(17,19,21,0.2)] bg-[#EEF1F3]">
              <button
                type="button"
                onClick={() => setViewMode('continuous')}
                className={`h-8 px-2.5 inline-flex items-center gap-1.5 font-sans-sc text-[11.5px] whitespace-nowrap cursor-pointer ${
                  viewMode === 'continuous'
                    ? 'bg-[#111315] text-[#FFFFFF]'
                    : 'text-[#4A5056] hover:text-[#111315]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>连续翻页</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('flatplan')}
                className={`h-8 px-2.5 inline-flex items-center gap-1.5 font-sans-sc text-[11.5px] whitespace-nowrap cursor-pointer ${
                  viewMode === 'flatplan'
                    ? 'bg-[#111315] text-[#FFFFFF]'
                    : 'text-[#4A5056] hover:text-[#111315]'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>落版总览</span>
              </button>
            </div>
          </div>

          {/* 右侧：页数统计 + 导出矢量 PDF + 关闭 */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden xl:flex items-center gap-2 font-mono text-[10.5px] text-[#4A5056] px-2.5 h-8 bg-[#EEF1F3] border border-[rgba(17,19,21,0.14)] tabular-nums">
              <span>{selectedWorksCount} 项作品</span>
              <span>·</span>
              <span className="text-[#111315] font-medium">
                共 {bookPlan.pages.length} 页
              </span>
            </div>

            <button
              type="button"
              disabled={isPreparingPrint}
              onClick={handleExportClick}
              className="h-8 px-4 bg-[#32F2EC] hover:bg-[#111315] text-[#111315] hover:text-[#32F2EC] border border-[#111315] font-sans-sc text-[12px] font-normal inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isPreparingPrint ? '准备排版中…' : '导出矢量 PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭 PDF 装帧工作台"
              className="h-8 w-8 flex items-center justify-center bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] hover:border-[#111315] text-[#111315] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 打印加载提示条 */}
        {printStatusText && (
          <div className="bg-[#111315] text-[#32F2EC] px-4 py-1.5 font-mono text-[11px] flex items-center justify-between">
            <span>{printStatusText}</span>
            <span>VECTOR PRINT PIPELINE</span>
          </div>
        )}

        {/* 三栏主工作区 */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* ==============================================================
              左栏：书本大纲（按阅读顺序排列，支持显隐、章节分组、上下排序）
              ============================================================== */}
          <aside className="w-[290px] xl:w-[310px] shrink-0 border-r border-[rgba(17,19,21,0.16)] bg-[#EEF1F3] flex flex-col">
            <div className="px-3.5 py-2.5 border-b border-[rgba(17,19,21,0.14)] flex items-center justify-between bg-[#E5E9EC]">
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#4A5056]">
                BOOK OUTLINE · 书本大纲
              </span>
              <span className="font-mono text-[10px] text-[#111315] tabular-nums">
                {bookPlan.pages.length}P
              </span>
            </div>

            <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-4">
              {/* 固定书本结构页开关 */}
              <div className="space-y-1">
                <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] px-1 pb-1">
                  FRONT &amp; BACK MATTER · 书本结构
                </div>
                {[
                  {
                    key: 'cover',
                    label: '00 封面 Cover',
                    checked: activeEdition.includeCover,
                    toggle: () =>
                      updateActiveEdition((ed) => ({
                        ...ed,
                        includeCover: !ed.includeCover,
                      })),
                    onSelect: () => {
                      const p = bookPlan.pages.find((x) => x.kind === 'cover');
                      if (p) focusPage(p);
                      else setInspectorTab('cover');
                    },
                  },
                  {
                    key: 'about',
                    label: '关于与理念 About',
                    checked: activeEdition.includeAbout,
                    toggle: () =>
                      updateActiveEdition((ed) => ({
                        ...ed,
                        includeAbout: !ed.includeAbout,
                      })),
                    onSelect: () => {
                      const p = bookPlan.pages.find((x) => x.kind === 'about');
                      if (p) focusPage(p);
                      else setInspectorTab('print-only');
                    },
                  },
                  {
                    key: 'cv',
                    label: '一页式简历 Print CV',
                    checked: activeEdition.printOnly.includeCvPage,
                    toggle: () =>
                      updateActiveEdition((ed) => ({
                        ...ed,
                        printOnly: {
                          ...ed.printOnly,
                          includeCvPage: !ed.printOnly.includeCvPage,
                        },
                      })),
                    onSelect: () => {
                      const p = bookPlan.pages.find((x) => x.kind === 'cv');
                      if (p) focusPage(p);
                      else setInspectorTab('print-only');
                    },
                  },
                  {
                    key: 'index',
                    label: '自动页码总目录 Index',
                    checked: activeEdition.includeIndex,
                    toggle: () =>
                      updateActiveEdition((ed) => ({
                        ...ed,
                        includeIndex: !ed.includeIndex,
                      })),
                    onSelect: () => {
                      const p = bookPlan.pages.find((x) => x.kind === 'index');
                      if (p) focusPage(p);
                    },
                  },
                  {
                    key: 'dividers',
                    label: '章节扉页 Dividers',
                    checked: activeEdition.includeChapterDividers,
                    toggle: () =>
                      updateActiveEdition((ed) => ({
                        ...ed,
                        includeChapterDividers: !ed.includeChapterDividers,
                      })),
                    onSelect: () => {
                      const p = bookPlan.pages.find((x) => x.kind === 'chapter');
                      if (p) focusPage(p);
                    },
                  },
                  {
                    key: 'colophon',
                    label: '封底联络与二维码',
                    checked: activeEdition.includeColophon,
                    toggle: () =>
                      updateActiveEdition((ed) => ({
                        ...ed,
                        includeColophon: !ed.includeColophon,
                      })),
                    onSelect: () => {
                      const p = bookPlan.pages.find((x) => x.kind === 'colophon');
                      if (p) focusPage(p);
                      else setInspectorTab('print-only');
                    },
                  },
                ].map((item) => {
                  const matchedPage = bookPlan.pages.find((p) =>
                    item.key === 'index' ? p.kind === 'index' : p.key === item.key
                  );
                  return (
                    <div
                      key={item.key}
                      className={`flex items-center justify-between gap-2 px-2 py-1.5 border ${
                        selectedPageKey === matchedPage?.key
                          ? 'bg-[#FFFFFF] border-[#111315]'
                          : 'bg-[#E5E9EC]/65 border-[rgba(17,19,21,0.12)] hover:bg-[#FFFFFF]'
                      }`}
                    >
                      <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={item.toggle}
                          className="accent-[#111315] cursor-pointer shrink-0"
                        />
                        <button
                          type="button"
                          onClick={item.onSelect}
                          className="font-sans-sc text-[11.5px] text-[#111315] truncate text-left flex-1 cursor-pointer"
                        >
                          {item.label}
                        </button>
                      </label>
                      {matchedPage && (
                        <span className="font-mono text-[9.5px] text-[#4A5056] tabular-nums shrink-0">
                          P.{String(matchedPage.pageNumber).padStart(2, '0')}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 章节与作品目录树 */}
              <div className="space-y-2.5">
                <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] px-1">
                  CHAPTERS &amp; WORKS · 章节与作品
                </div>

                {activeEdition.chapters.map((ch, chIdx) => {
                  const enabledCount = ch.projectIds.filter(
                    (id) => activeEdition.projectOverrides[id]?.enabled
                  ).length;

                  return (
                    <div
                      key={ch.id}
                      className="border border-[rgba(17,19,21,0.16)] bg-[#E5E9EC]/75"
                    >
                      {/* 章节头 */}
                      <div className="px-2 py-2 bg-[#DCE2E6]/80 border-b border-[rgba(17,19,21,0.12)] flex items-center justify-between gap-1.5">
                        <label className="flex items-center gap-1.5 min-w-0 flex-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={ch.enabled}
                            onChange={() => updateChapter(ch.id, { enabled: !ch.enabled })}
                            className="accent-[#111315] shrink-0 cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedChapterId(ch.id);
                              setInspectorTab('project');
                              const chPage = bookPlan.pages.find(
                                (p) => p.key === `chapter-${ch.id}`
                              );
                              if (chPage) focusPage(chPage);
                            }}
                            className="text-left min-w-0 flex-1 cursor-pointer"
                          >
                            <div className="font-sans-sc text-[11.5px] font-normal text-[#111315] truncate">
                              {String(chIdx + 1).padStart(2, '0')} {ch.titleZh}
                            </div>
                          </button>
                        </label>

                        <span className="font-mono text-[9px] text-[#4A5056] tabular-nums shrink-0">
                          {enabledCount}/{ch.projectIds.length}
                        </span>

                        <div className="flex items-center shrink-0">
                          <button
                            type="button"
                            disabled={chIdx === 0}
                            onClick={() => moveChapter(chIdx, -1)}
                            className="p-0.5 text-[#4A5056] hover:text-[#111315] disabled:opacity-30 cursor-pointer"
                            title="上移章节"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={chIdx === activeEdition.chapters.length - 1}
                            onClick={() => moveChapter(chIdx, 1)}
                            className="p-0.5 text-[#4A5056] hover:text-[#111315] disabled:opacity-30 cursor-pointer"
                            title="下移章节"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* 章节内项目列表 */}
                      <div className="divide-y divide-[rgba(17,19,21,0.08)]">
                        {ch.projectIds.map((projId, pIdx) => {
                          const proj = catalogMap.get(projId);
                          if (!proj) return null;
                          const ov = activeEdition.projectOverrides[projId];
                          const isEnabled = Boolean(ov?.enabled && ch.enabled);
                          const projPage = bookPlan.pages.find(
                            (p) => p.key === `project-${projId}`
                          );
                          const isSelected =
                            selectedProjectId === projId &&
                            inspectorTab === 'project' &&
                            !selectedChapterId;

                          return (
                            <div
                              key={projId}
                              className={`px-2 py-1.5 flex items-center justify-between gap-1.5 transition-colors ${
                                isSelected
                                  ? 'bg-[#FFFFFF] border-l-2 border-l-[#32F2EC]'
                                  : isEnabled
                                  ? 'bg-[#EEF1F3]/75 hover:bg-[#FFFFFF]'
                                  : 'bg-transparent opacity-60 hover:opacity-100'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(ov?.enabled)}
                                onChange={() => toggleProjectEnabled(projId)}
                                className="accent-[#111315] shrink-0 cursor-pointer"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedProjectId(projId);
                                  setSelectedChapterId(null);
                                  setInspectorTab('project');
                                  if (projPage) focusPage(projPage);
                                }}
                                className="min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <div className="font-sans-sc text-[11px] text-[#111315] truncate">
                                  {ov?.customTitle?.trim() || proj.title}
                                </div>
                              </button>

                              {projPage && (
                                <span className="font-mono text-[9px] text-[#4A5056] tabular-nums shrink-0">
                                  P.{String(projPage.pageNumber).padStart(2, '0')}
                                </span>
                              )}

                              <div className="flex items-center shrink-0">
                                <button
                                  type="button"
                                  disabled={pIdx === 0}
                                  onClick={() => moveProjectInChapter(ch.id, pIdx, -1)}
                                  className="p-0.5 text-[#4A5056] hover:text-[#111315] disabled:opacity-25 cursor-pointer"
                                  title="上移项目"
                                >
                                  <ArrowUp className="w-2.5 h-2.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={pIdx === ch.projectIds.length - 1}
                                  onClick={() => moveProjectInChapter(ch.id, pIdx, 1)}
                                  className="p-0.5 text-[#4A5056] hover:text-[#111315] disabled:opacity-25 cursor-pointer"
                                  title="下移项目"
                                >
                                  <ArrowDown className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* ==============================================================
              中栏：实时画幅预览（连续翻页视图 / 全书落版缩略图网格）
              ============================================================== */}
          <section className="flex-1 min-w-0 flex flex-col bg-[#CBD2D8]/80 relative">
            <div className="h-[36px] shrink-0 px-4 border-b border-[rgba(17,19,21,0.14)] bg-[#DCE2E6] flex items-center justify-between gap-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#4A5056] truncate">
                {dims.label} · {viewMode === 'continuous' ? 'CONTINUOUS PREVIEW' : 'FLATPLAN CONTACT SHEET'}
              </div>

              {viewMode === 'continuous' && (
                <div className="flex items-center gap-1 shrink-0">
                  {(['fit', 0.55, 0.72, 0.9] as const).map((z) => (
                    <button
                      key={String(z)}
                      type="button"
                      onClick={() => setZoomMode(z)}
                      className={`px-2 py-0.5 font-mono text-[9.5px] border cursor-pointer ${
                        zoomMode === z
                          ? 'bg-[#111315] text-[#FFFFFF] border-[#111315]'
                          : 'bg-[#FFFFFF] text-[#4A5056] border-[rgba(17,19,21,0.18)] hover:text-[#111315]'
                      }`}
                    >
                      {z === 'fit' ? '自适应' : `${Math.round(z * 100)}%`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div
              ref={centerScrollRef}
              className="flex-1 overflow-auto custom-scroll p-6 sm:p-8"
            >
              {bookPlan.pages.length === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <div className="bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] p-8 text-center max-w-sm space-y-2">
                    <div className="font-serif-sc text-[18px] text-[#111315]">
                      当前版本尚未勾选任何页面
                    </div>
                    <p className="font-sans-sc text-[12px] text-[#4A5056]">
                      请在左侧书本大纲中勾选封面、关于页或需要收录的作品项目。
                    </p>
                  </div>
                </div>
              ) : viewMode === 'continuous' ? (
                <div className="flex flex-col items-center gap-7 pb-12">
                  {bookPlan.pages.map((page) => (
                    <div key={page.key} className="flex flex-col items-start gap-1.5">
                      <div className="w-full flex items-center justify-between font-mono text-[10px] text-[#4A5056]">
                        <span>
                          P.{String(page.pageNumber).padStart(2, '0')} · {page.label}
                        </span>
                        <span className="uppercase">{page.kind}</span>
                      </div>
                      <PdfBookRenderer
                        edition={activeEdition}
                        pages={bookPlan.pages}
                        indexGroups={bookPlan.indexGroups}
                        catalogMap={catalogMap}
                        aspectRatios={aspectRatios}
                        mode="preview"
                        previewScale={previewScale}
                        selectedPageKey={selectedPageKey}
                        onSelectPage={focusPage}
                        onlyPageKey={page.key}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                /* 全书落版缩略图网格（Flatplan Grid） */
                <div className="flex flex-wrap gap-6 justify-start pb-12">
                  {bookPlan.pages.map((page) => (
                    <div
                      key={page.key}
                      className="flex flex-col gap-1.5"
                      style={{ width: `${Math.round(dims.widthPx * flatplanScale)}px` }}
                    >
                      <PdfBookRenderer
                        edition={activeEdition}
                        pages={bookPlan.pages}
                        indexGroups={bookPlan.indexGroups}
                        catalogMap={catalogMap}
                        aspectRatios={aspectRatios}
                        mode="preview"
                        previewScale={flatplanScale}
                        selectedPageKey={selectedPageKey}
                        onSelectPage={(p) => {
                          focusPage(p);
                          setViewMode('continuous');
                        }}
                        onlyPageKey={page.key}
                      />
                      <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] text-[#111315]">
                        <span className="truncate font-sans-sc text-[10.5px]">
                          {page.label}
                        </span>
                        <span className="bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] px-1.5 py-0.5 tabular-nums shrink-0">
                          {String(page.pageNumber).padStart(2, '0')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ==============================================================
              右栏：当前页微调 & 纸面私密层（Inspector）
              ============================================================== */}
          <aside className="w-[330px] xl:w-[360px] shrink-0 border-l border-[rgba(17,19,21,0.16)] bg-[#EEF1F3] flex flex-col">
            {/* 顶部 3 选项卡 */}
            <div className="grid grid-cols-3 border-b border-[rgba(17,19,21,0.16)] bg-[#E5E9EC] divide-x divide-[rgba(17,19,21,0.14)]">
              {[
                { id: 'cover' as const, label: '定向封面', icon: FileText },
                { id: 'print-only' as const, label: '纸面私密', icon: Lock },
                { id: 'project' as const, label: '当前项目', icon: Layers },
              ].map((t) => {
                const Icon = t.icon;
                const active = inspectorTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setInspectorTab(t.id)}
                    className={`h-[40px] flex items-center justify-center gap-1.5 font-sans-sc text-[11.5px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#32F2EC] text-[#111315] font-medium'
                        : 'text-[#4A5056] hover:bg-[#FFFFFF] hover:text-[#111315]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-5 select-text">
              {/* ---------- TAB 1: 定向封面定制 ---------- */}
              {inspectorTab === 'cover' && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] block">
                      COVER LAYOUT · 封面版式
                    </label>
                    <div className="grid grid-cols-2 border border-[rgba(17,19,21,0.2)] divide-x divide-[rgba(17,19,21,0.2)]">
                      {(
                        [
                          { id: 'editorial', label: '留白图文封面' },
                          { id: 'bleed', label: '满出血主图封面' },
                        ] as { id: CoverLayoutStyle; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateActiveEdition((ed) => ({
                              ...ed,
                              cover: { ...ed.cover, layout: opt.id },
                            }))
                          }
                          className={`py-2 font-sans-sc text-[11.5px] cursor-pointer ${
                            activeEdition.cover.layout === opt.id
                              ? 'bg-[#111315] text-[#FFFFFF]'
                              : 'bg-[#FFFFFF] text-[#4A5056] hover:text-[#111315]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] block">
                      DEDICATION · 定向公司 / 岗位致意
                    </label>
                    <input
                      type="text"
                      value={activeEdition.cover.dedication}
                      placeholder="Selected Works for [目标公司 / 岗位名]"
                      onChange={(e) =>
                        updateActiveEdition((ed) => ({
                          ...ed,
                          cover: { ...ed.cover, dedication: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-mono text-[11px] text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] block">
                      HEADLINE · 封面主标题
                    </label>
                    <input
                      type="text"
                      value={activeEdition.cover.headline}
                      onChange={(e) =>
                        updateActiveEdition((ed) => ({
                          ...ed,
                          cover: { ...ed.cover, headline: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-serif-sc text-[13px] text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] block">
                      SUBTITLE · 封面副标题
                    </label>
                    <textarea
                      rows={2}
                      value={activeEdition.cover.subtitle}
                      onChange={(e) =>
                        updateActiveEdition((ed) => ({
                          ...ed,
                          cover: { ...ed.cover, subtitle: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[11.5px] text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] block">
                      EDITION MARK · 版本号与日期印记
                    </label>
                    <input
                      type="text"
                      value={activeEdition.cover.editionMark}
                      onChange={(e) =>
                        updateActiveEdition((ed) => ({
                          ...ed,
                          cover: { ...ed.cover, editionMark: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-mono text-[11px] text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                  </div>

                  {/* 封面主图选择 / 上传 */}
                  <div className="space-y-2 pt-2 border-t border-[rgba(17,19,21,0.14)]">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                        COVER PLATE · 封面主视觉
                      </span>
                      <label className="inline-flex items-center gap-1 px-2 py-1 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] hover:border-[#111315] font-sans-sc text-[10.5px] text-[#111315] cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>本地上传</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleLocalImageUpload(e.target.files?.[0], (url) =>
                              updateActiveEdition((ed) => ({
                                ...ed,
                                cover: { ...ed.cover, coverImageUrl: url },
                              }))
                            )
                          }
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 max-h-[160px] overflow-y-auto custom-scroll p-1 bg-[#E5E9EC] border border-[rgba(17,19,21,0.12)]">
                      {catalog.slice(0, 16).map((p) => {
                        const isPicked = activeEdition.cover.coverImageUrl === p.heroImage;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            title={p.title}
                            onClick={() =>
                              updateActiveEdition((ed) => ({
                                ...ed,
                                cover: { ...ed.cover, coverImageUrl: p.heroImage },
                              }))
                            }
                            className={`aspect-[4/3] overflow-hidden border cursor-pointer ${
                              isPicked
                                ? 'border-[#111315] ring-2 ring-[#32F2EC]'
                                : 'border-[rgba(17,19,21,0.16)] opacity-80 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={p.heroImage}
                              alt={p.title}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------- TAB 2: 纸面专属私密层（Print-Only Layer） ---------- */}
              {inspectorTab === 'print-only' && (
                <div className="space-y-4">
                  <div className="bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] p-3 text-[11px] font-sans-sc text-[#4A5056] space-y-1">
                    <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#111315] flex items-center gap-1.5">
                      <Lock className="w-3 h-3" />
                      <span>PRINT-ONLY PRIVATE LAYER</span>
                    </div>
                    <p>
                      以下信息仅保存在你当前浏览器的本地存储中，只用于导出的 PDF，绝不写入公开网站代码。
                    </p>
                  </div>

                  {/* 投递附言 */}
                  <div className="space-y-1.5">
                    <label className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] block">
                      TAILORED FOREWORD · 投递附言（融入开篇 About）
                    </label>
                    <textarea
                      rows={3}
                      value={activeEdition.printOnly.tailoredForeword}
                      placeholder="选填：针对本次目标公司/岗位的简短自述或求职序言…"
                      onChange={(e) =>
                        updateActiveEdition((ed) => ({
                          ...ed,
                          printOnly: { ...ed.printOnly, tailoredForeword: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[11.5px] text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                  </div>

                  {/* 一页式简历开关与位置 */}
                  <div className="p-3 bg-[#E5E9EC] border border-[rgba(17,19,21,0.14)] space-y-2.5">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="font-sans-sc text-[12px] text-[#111315]">
                        插入「一页式正式简历」页
                      </span>
                      <input
                        type="checkbox"
                        checked={activeEdition.printOnly.includeCvPage}
                        onChange={(e) =>
                          updateActiveEdition((ed) => ({
                            ...ed,
                            printOnly: {
                              ...ed.printOnly,
                              includeCvPage: e.target.checked,
                            },
                          }))
                        }
                        className="accent-[#111315] cursor-pointer"
                      />
                    </label>

                    {activeEdition.printOnly.includeCvPage && (
                      <div className="grid grid-cols-2 border border-[rgba(17,19,21,0.18)] divide-x divide-[rgba(17,19,21,0.18)]">
                        {(
                          [
                            { id: 'after-about', label: '放于 About 之后' },
                            { id: 'before-colophon', label: '放于全书末尾' },
                          ] as const
                        ).map((pos) => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() =>
                              updateActiveEdition((ed) => ({
                                ...ed,
                                printOnly: { ...ed.printOnly, cvPlacement: pos.id },
                              }))
                            }
                            className={`py-1.5 font-sans-sc text-[11px] cursor-pointer ${
                              activeEdition.printOnly.cvPlacement === pos.id
                                ? 'bg-[#111315] text-[#FFFFFF]'
                                : 'bg-[#FFFFFF] text-[#4A5056]'
                            }`}
                          >
                            {pos.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 私密联系方式 */}
                  <div className="space-y-2.5">
                    <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                      PRIVATE CONTACT · 纸面联络信息
                    </div>
                    <input
                      type="text"
                      value={activeEdition.printOnly.privatePhone}
                      placeholder="手机号码（仅显示在 PDF 简历与封底）"
                      onChange={(e) =>
                        updateActiveEdition((ed) => ({
                          ...ed,
                          printOnly: { ...ed.printOnly, privatePhone: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-mono text-[11px] text-[#111315]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={activeEdition.printOnly.privateEmail}
                        placeholder="邮箱"
                        onChange={(e) =>
                          updateActiveEdition((ed) => ({
                            ...ed,
                            printOnly: { ...ed.printOnly, privateEmail: e.target.value },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-mono text-[11px] text-[#111315]"
                      />
                      <input
                        type="text"
                        value={activeEdition.printOnly.privateWechat}
                        placeholder="微信号"
                        onChange={(e) =>
                          updateActiveEdition((ed) => ({
                            ...ed,
                            printOnly: { ...ed.printOnly, privateWechat: e.target.value },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-mono text-[11px] text-[#111315]"
                      />
                    </div>
                    <input
                      type="text"
                      value={activeEdition.printOnly.availability}
                      placeholder="求职意向 / 当前状态"
                      onChange={(e) =>
                        updateActiveEdition((ed) => ({
                          ...ed,
                          printOnly: { ...ed.printOnly, availability: e.target.value },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[11px] text-[#111315]"
                    />
                    <div className="space-y-1">
                      <label className="font-mono text-[9px] uppercase text-[#4A5056] block">
                        LIVE SITE URL · 封底矢量二维码指向链接
                      </label>
                      <input
                        type="url"
                        value={activeEdition.printOnly.portfolioLiveUrl}
                        onChange={(e) =>
                          updateActiveEdition((ed) => ({
                            ...ed,
                            printOnly: { ...ed.printOnly, portfolioLiveUrl: e.target.value },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-mono text-[10.5px] text-[#111315]"
                      />
                    </div>
                  </div>

                  {/* 简历履历快速微调 */}
                  <div className="space-y-2.5 pt-2 border-t border-[rgba(17,19,21,0.14)]">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                        EXPERIENCE · 简历工作履历
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveEdition((ed) => ({
                            ...ed,
                            printOnly: {
                              ...ed.printOnly,
                              experiences: [
                                ...ed.printOnly.experiences,
                                {
                                  id: `exp-${Date.now()}`,
                                  period: '2020 — 2021',
                                  role: '新增职位名称',
                                  org: '机构 / 城市',
                                  summary: '一句话概括关键项目与职责成果。',
                                },
                              ],
                            },
                          }))
                        }
                        className="font-mono text-[9.5px] px-2 py-0.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] hover:border-[#111315] cursor-pointer"
                      >
                        + 添加
                      </button>
                    </div>
                    {activeEdition.printOnly.experiences.map((exp, idx) => (
                      <div
                        key={exp.id}
                        className="p-2.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] space-y-1.5"
                      >
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={exp.role}
                            onChange={(e) =>
                              updateActiveEdition((ed) => ({
                                ...ed,
                                printOnly: {
                                  ...ed.printOnly,
                                  experiences: ed.printOnly.experiences.map((item, i) =>
                                    i === idx ? { ...item, role: e.target.value } : item
                                  ),
                                },
                              }))
                            }
                            className="flex-1 px-2 py-1 border border-[rgba(17,19,21,0.16)] font-sans-sc text-[11px]"
                          />
                          <input
                            type="text"
                            value={exp.period}
                            onChange={(e) =>
                              updateActiveEdition((ed) => ({
                                ...ed,
                                printOnly: {
                                  ...ed.printOnly,
                                  experiences: ed.printOnly.experiences.map((item, i) =>
                                    i === idx ? { ...item, period: e.target.value } : item
                                  ),
                                },
                              }))
                            }
                            className="w-24 px-1.5 py-1 border border-[rgba(17,19,21,0.16)] font-mono text-[10px]"
                          />
                          {activeEdition.printOnly.experiences.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveEdition((ed) => ({
                                  ...ed,
                                  printOnly: {
                                    ...ed.printOnly,
                                    experiences: ed.printOnly.experiences.filter(
                                      (_, i) => i !== idx
                                    ),
                                  },
                                }))
                              }
                              className="p-1 text-[#4A5056] hover:text-[#111315] cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={exp.org}
                          onChange={(e) =>
                            updateActiveEdition((ed) => ({
                              ...ed,
                              printOnly: {
                                ...ed.printOnly,
                                experiences: ed.printOnly.experiences.map((item, i) =>
                                  i === idx ? { ...item, org: e.target.value } : item
                                ),
                              },
                            }))
                          }
                          className="w-full px-2 py-1 border border-[rgba(17,19,21,0.14)] font-sans-sc text-[10.5px] text-[#4A5056]"
                        />
                        <textarea
                          rows={2}
                          value={exp.summary}
                          onChange={(e) =>
                            updateActiveEdition((ed) => ({
                              ...ed,
                              printOnly: {
                                ...ed.printOnly,
                                experiences: ed.printOnly.experiences.map((item, i) =>
                                  i === idx ? { ...item, summary: e.target.value } : item
                                ),
                              },
                            }))
                          }
                          className="w-full px-2 py-1 border border-[rgba(17,19,21,0.14)] font-sans-sc text-[10.5px]"
                        />
                      </div>
                    ))}
                  </div>

                  {/* 核心能力每行一项 */}
                  <div className="space-y-1.5 pt-2 border-t border-[rgba(17,19,21,0.14)]">
                    <label className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] block">
                      CORE SKILLS · 核心能力（每行一条）
                    </label>
                    <textarea
                      rows={5}
                      value={activeEdition.printOnly.coreSkills.join('\n')}
                      onChange={(e) =>
                        updateActiveEdition((ed) => ({
                          ...ed,
                          printOnly: {
                            ...ed.printOnly,
                            coreSkills: e.target.value
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[11px] text-[#111315]"
                    />
                  </div>
                </div>
              )}

              {/* ---------- TAB 3: 当前章节或单项目纸面微调 ---------- */}
              {inspectorTab === 'project' && (
                <div className="space-y-4">
                  {activeChapterObj ? (
                    /* 章节扉页编辑 */
                    <div className="space-y-3">
                      <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                        CHAPTER SETTINGS · 自定义章节标题
                      </div>
                      <div className="space-y-1">
                        <label className="font-mono text-[9px] text-[#4A5056] block">
                          中文章节名
                        </label>
                        <input
                          type="text"
                          value={activeChapterObj.titleZh}
                          onChange={(e) =>
                            updateChapter(activeChapterObj.id, { titleZh: e.target.value })
                          }
                          className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-serif-sc text-[13px]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-mono text-[9px] text-[#4A5056] block">
                          英文章节眉标
                        </label>
                        <input
                          type="text"
                          value={activeChapterObj.titleEn}
                          onChange={(e) =>
                            updateChapter(activeChapterObj.id, { titleEn: e.target.value })
                          }
                          className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-mono text-[11px]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-mono text-[9px] text-[#4A5056] block">
                          扉页简短说明
                        </label>
                        <textarea
                          rows={3}
                          value={activeChapterObj.description}
                          onChange={(e) =>
                            updateChapter(activeChapterObj.id, {
                              description: e.target.value,
                            })
                          }
                          className="w-full px-2.5 py-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[11.5px]"
                        />
                      </div>
                    </div>
                  ) : activeProject && activeProjectOverride ? (
                    /* 单项目纸面微调 */
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-[rgba(17,19,21,0.14)]">
                        <div>
                          <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#4A5056]">
                            PROJECT OVERRIDE · 仅作用于本 PDF 版本
                          </div>
                          <div className="font-serif-sc text-[15px] text-[#111315] mt-0.5">
                            {activeProject.title}
                          </div>
                        </div>
                        <button
                          type="button"
                          title="恢复原站默认文案与配图"
                          onClick={() =>
                            updateProjectOverride(activeProject.id, {
                              customTitle: undefined,
                              customHook: undefined,
                              customRole: undefined,
                              customYear: undefined,
                              customLocation: undefined,
                              customScale: undefined,
                              customSummary: undefined,
                              customHeroImage: undefined,
                              customStillImage: undefined,
                              hiddenImageUrls: [],
                              layout: 'standard',
                              galleryMode: 'one-page',
                              includeExtendedGallery: true,
                            })
                          }
                          className="px-2 py-1 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] hover:border-[#111315] font-sans-sc text-[10.5px] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>恢复原站</span>
                        </button>
                      </div>

                      {/* 单页版式切换 */}
                      <div className="space-y-1.5">
                        <label className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] block">
                          SPREAD LAYOUT · 首页面版式
                        </label>
                        <div className="grid grid-cols-3 border border-[rgba(17,19,21,0.2)] divide-x divide-[rgba(17,19,21,0.2)]">
                          {(
                            [
                              { id: 'standard', label: '标准图文' },
                              { id: 'hero-bleed', label: '主图满出血' },
                              { id: 'gallery-grid', label: '多图网格' },
                            ] as { id: ProjectSpreadLayout; label: string }[]
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updateProjectOverride(activeProject.id, { layout: opt.id })
                              }
                              className={`py-1.5 font-sans-sc text-[11px] cursor-pointer ${
                                activeProjectOverride.layout === opt.id
                                  ? 'bg-[#111315] text-[#FFFFFF]'
                                  : 'bg-[#FFFFFF] text-[#4A5056] hover:text-[#111315]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 归属章节 & 剩余配图续页策略（按横竖比例智能排布） */}
                      <div className="grid grid-cols-1 gap-2.5">
                        <div className="space-y-1">
                          <label className="font-mono text-[9px] uppercase text-[#4A5056] block">
                            归属章节
                          </label>
                          <select
                            value={activeProjectChapter?.id ?? activeProject.defaultChapterId}
                            onChange={(e) =>
                              moveProjectToChapter(activeProject.id, e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[11.5px]"
                          >
                            {activeEdition.chapters.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.titleZh}
                              </option>
                            ))}
                          </select>
                        </div>

                        {activeProjectOverride.layout !== 'gallery-grid' && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <label className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#4A5056]">
                                GALLERY PLATES · 剩余配图续页
                              </label>
                              <span className="font-mono text-[8.5px] text-[#4A5056]">
                                剩余{' '}
                                {
                                  activeProject.gallery.filter(
                                    (g) =>
                                      g.url !==
                                        (activeProjectOverride.customStillImage?.trim() ||
                                          activeProjectOverride.customHeroImage?.trim() ||
                                          activeProject.heroImage) &&
                                      !activeProjectOverride.hiddenImageUrls.includes(g.url)
                                  ).length
                                }{' '}
                                张
                              </span>
                            </div>
                            <div className="grid grid-cols-3 border border-[rgba(17,19,21,0.2)] divide-x divide-[rgba(17,19,21,0.2)]">
                              {(
                                [
                                  { id: 'none', label: '仅主图单页' },
                                  { id: 'one-page', label: '另起1页配图' },
                                  { id: 'all-pages', label: '全部配图分页' },
                                ] as { id: ProjectGalleryMode; label: string }[]
                              ).map((opt) => {
                                const currentMode: ProjectGalleryMode =
                                  activeProjectOverride.galleryMode ??
                                  (activeProjectOverride.includeExtendedGallery
                                    ? 'one-page'
                                    : 'none');
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                      updateProjectOverride(activeProject.id, {
                                        galleryMode: opt.id,
                                        includeExtendedGallery: opt.id !== 'none',
                                      })
                                    }
                                    className={`py-1.5 font-sans-sc text-[10.5px] cursor-pointer ${
                                      currentMode === opt.id
                                        ? 'bg-[#111315] text-[#FFFFFF]'
                                        : 'bg-[#FFFFFF] text-[#4A5056] hover:text-[#111315]'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                            <div className="font-sans-sc text-[10px] text-[#4A5056] leading-[1.45]">
                              自动识别每张配图的横/竖比例，竖图并列排布、横图分层舒展，完整呈现不裁切。
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 文案与元数据纸面微调 */}
                      <div className="space-y-2.5 pt-2 border-t border-[rgba(17,19,21,0.14)]">
                        <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056]">
                          COPY &amp; METADATA · 纸面文案微调
                        </div>
                        <input
                          type="text"
                          value={activeProjectOverride.customTitle ?? activeProject.title}
                          onChange={(e) =>
                            updateProjectOverride(activeProject.id, {
                              customTitle: e.target.value,
                            })
                          }
                          placeholder="项目标题"
                          className="w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-serif-sc text-[12.5px]"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={activeProjectOverride.customYear ?? activeProject.year}
                            onChange={(e) =>
                              updateProjectOverride(activeProject.id, {
                                customYear: e.target.value,
                              })
                            }
                            placeholder="年份"
                            className="px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-mono text-[11px]"
                          />
                          <input
                            type="text"
                            value={
                              activeProjectOverride.customLocation ?? activeProject.location
                            }
                            onChange={(e) =>
                              updateProjectOverride(activeProject.id, {
                                customLocation: e.target.value,
                              })
                            }
                            placeholder="城市/地点"
                            className="px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[11px]"
                          />
                        </div>
                        <input
                          type="text"
                          value={activeProjectOverride.customRole ?? activeProject.role}
                          onChange={(e) =>
                            updateProjectOverride(activeProject.id, {
                              customRole: e.target.value,
                            })
                          }
                          placeholder="个人职责"
                          className="w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[11px]"
                        />
                        <input
                          type="text"
                          value={
                            activeProjectOverride.customScale ?? activeProject.specs.scale
                          }
                          onChange={(e) =>
                            updateProjectOverride(activeProject.id, {
                              customScale: e.target.value,
                            })
                          }
                          placeholder="规模/尺度"
                          className="w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[11px]"
                        />
                        <textarea
                          rows={2}
                          value={activeProjectOverride.customHook ?? activeProject.hook}
                          onChange={(e) =>
                            updateProjectOverride(activeProject.id, {
                              customHook: e.target.value,
                            })
                          }
                          placeholder="一句话亮点摘要"
                          className="w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[11px]"
                        />
                        <textarea
                          rows={3}
                          value={
                            activeProjectOverride.customSummary ?? activeProject.whatIDid
                          }
                          onChange={(e) =>
                            updateProjectOverride(activeProject.id, {
                              customSummary: e.target.value,
                            })
                          }
                          placeholder="设计与落地说明"
                          className="w-full px-2.5 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[11px]"
                        />
                      </div>

                      {/* 视频/交互静态定格图替换 */}
                      {(activeProject.sourceType === 'ai-lab' || activeProject.videoUrl) && (
                        <div className="p-3 bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] space-y-2">
                          <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#111315]">
                            INTERACTIVE / VIDEO STILL · 动效纸面定格图
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#E5E9EC] border border-[rgba(17,19,21,0.2)] hover:border-[#111315] font-sans-sc text-[11px] cursor-pointer">
                              <Upload className="w-3 h-3" />
                              <span>上传定格图</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleLocalImageUpload(e.target.files?.[0], (url) =>
                                    updateProjectOverride(activeProject.id, {
                                      customStillImage: url,
                                    })
                                  )
                                }
                              />
                            </label>
                            {activeProject.videoUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  captureVideoFrame(activeProject.videoUrl!, (url) =>
                                    updateProjectOverride(activeProject.id, {
                                      customStillImage: url,
                                    })
                                  )
                                }
                                className="px-2.5 py-1.5 bg-[#E5E9EC] border border-[rgba(17,19,21,0.2)] hover:border-[#111315] font-sans-sc text-[11px] cursor-pointer"
                              >
                                自动抓取视频帧
                              </button>
                            )}
                            {activeProjectOverride.customStillImage && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateProjectOverride(activeProject.id, {
                                    customStillImage: undefined,
                                  })
                                }
                                className="px-2 py-1.5 font-mono text-[10px] text-[#4A5056] hover:text-[#111315] cursor-pointer"
                              >
                                清除
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* 配图筛选与主视觉图指定 */}
                      <div className="space-y-2 pt-2 border-t border-[rgba(17,19,21,0.14)]">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#4A5056] inline-flex items-center gap-1.5">
                            <ImageIcon className="w-3 h-3" />
                            <span>IMAGES · 选主图 / 隐藏次要配图</span>
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { url: activeProject.heroImage, caption: '默认主图' },
                            ...activeProject.gallery.filter(
                              (g) => g.url !== activeProject.heroImage
                            ),
                          ].map((img, i) => {
                            const currentHero =
                              activeProjectOverride.customHeroImage ||
                              activeProject.heroImage;
                            const isHero = currentHero === img.url;
                            const isHidden = activeProjectOverride.hiddenImageUrls.includes(
                              img.url
                            );

                            const imgRatio = aspectRatios[img.url];
                            const orient = imgRatio ? classifyAspect(imgRatio) : null;
                            const orientLabel =
                              orient === 'portrait'
                                ? '竖图'
                                : orient === 'square'
                                ? '方图'
                                : orient === 'landscape'
                                ? '横图'
                                : null;

                            return (
                              <div
                                key={`${img.url}-${i}`}
                                className={`border bg-[#FFFFFF] p-1 space-y-1 ${
                                  isHero
                                    ? 'border-[#111315] ring-1 ring-[#32F2EC]'
                                    : isHidden
                                    ? 'border-[rgba(17,19,21,0.12)] opacity-45'
                                    : 'border-[rgba(17,19,21,0.18)]'
                                }`}
                              >
                                <div className="relative aspect-[16/10] overflow-hidden bg-[#EEF1F3]">
                                  <img
                                    src={img.url}
                                    alt={img.caption}
                                    className="w-full h-full object-contain"
                                  />
                                  {orientLabel && (
                                    <span className="absolute top-1 right-1 bg-[#111315]/82 text-[#FFFFFF] font-mono text-[8px] px-1 py-0.5 leading-none">
                                      {orientLabel}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center justify-between gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateProjectOverride(activeProject.id, {
                                        customHeroImage: img.url,
                                        hiddenImageUrls:
                                          activeProjectOverride.hiddenImageUrls.filter(
                                            (u) => u !== img.url
                                          ),
                                      })
                                    }
                                    className={`px-1.5 py-0.5 font-mono text-[9px] inline-flex items-center gap-1 cursor-pointer ${
                                      isHero
                                        ? 'bg-[#32F2EC] text-[#111315] font-medium'
                                        : 'bg-[#E5E9EC] text-[#4A5056] hover:text-[#111315]'
                                    }`}
                                  >
                                    <Star className="w-2.5 h-2.5" />
                                    <span>{isHero ? '主图' : '设为主图'}</span>
                                  </button>

                                  {!isHero && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = isHidden
                                          ? activeProjectOverride.hiddenImageUrls.filter(
                                              (u) => u !== img.url
                                            )
                                          : [
                                              ...activeProjectOverride.hiddenImageUrls,
                                              img.url,
                                            ];
                                        updateProjectOverride(activeProject.id, {
                                          hiddenImageUrls: next,
                                        });
                                      }}
                                      className="p-1 text-[#4A5056] hover:text-[#111315] cursor-pointer"
                                      title={isHidden ? '恢复显示' : '在 PDF 中隐藏此图'}
                                    >
                                      {isHidden ? (
                                        <EyeOff className="w-3 h-3" />
                                      ) : (
                                        <Eye className="w-3 h-3" />
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] font-sans-sc text-[12px] text-[#4A5056]">
                      点击左侧大纲中的任意项目或章节，即可在此微调纸面文案、版式与配图。
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* ====================================================================
          导出前极简一次性提示条（提醒开启“背景图形”与“无边距”）
          ==================================================================== */}
      {showPrintTip && (
        <div className="pdf-studio-chrome fixed inset-0 z-[110] bg-[#111315]/55 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#111315] max-w-[440px] w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(17,19,21,0.14)] pb-3">
              <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#111315]">
                <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/40 inline-block" />
                <span>VECTOR PDF EXPORT CHECKLIST</span>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintTip(false)}
                className="text-[#4A5056] hover:text-[#111315] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 font-sans-sc text-[12.5px] text-[#111315] leading-[1.65]">
              <p>
                即将调用浏览器原生矢量打印引擎生成真矢量 PDF（文字可复制、链接与二维码均可交互）。请在接下来的打印弹窗中确认两项设置：
              </p>
              <div className="bg-[#E5E9EC] border border-[rgba(17,19,21,0.14)] p-3 space-y-1.5 text-[12px]">
                <div>
                  <strong className="font-medium">1. 目标打印机：</strong>选择「另存为 PDF / Save as PDF」
                </div>
                <div>
                  <strong className="font-medium">2. 更多设置：</strong>边距选「无 / None」，并勾选「背景图形 / Background graphics」
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPrintTip(false)}
                className="px-4 py-2 bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] font-sans-sc text-[12px] text-[#4A5056] hover:text-[#111315] cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.setItem(PRINT_TIP_DISMISSED_KEY, '1');
                  } catch {
                    // ignore
                  }
                  executeVectorPrint();
                }}
                className="px-5 py-2 bg-[#32F2EC] hover:bg-[#111315] text-[#111315] hover:text-[#32F2EC] border border-[#111315] font-sans-sc text-[12px] cursor-pointer"
              >
                知道了，开始导出 PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          纯净矢量打印队列（通过 Portal 挂在 body 根级，屏幕上隐藏，@media print 独占输出）
          ==================================================================== */}
      {createPortal(
        <div id="pdf-print-root" ref={printRootRef} aria-hidden="true">
          <PdfBookRenderer
            edition={activeEdition}
            pages={bookPlan.pages}
            indexGroups={bookPlan.indexGroups}
            catalogMap={catalogMap}
            aspectRatios={aspectRatios}
            mode="print"
          />
        </div>,
        document.body
      )}
    </>
  );
}
