import { useState, useMemo } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring } from 'motion/react';
import { PROJECTS, Project } from '../data/portfolioData';
import { getLocalizedProject } from '../data/spatialChinese';
import { LayoutGrid, List, Search, ArrowUpRight, Image as ImageIcon } from 'lucide-react';
import { Reveal, STUDIO_EASE } from './MotionPrimitives';
import { CjkText } from './CjkText';

interface CuratedWorksProps {
  activeRole?: string;
  onOpenProject: (projectId: string) => void;
}

export function CuratedWorks({ activeRole = 'director', onOpenProject }: CuratedWorksProps) {
  // 默认以视觉画廊优先展示摄影档案，完整保留画廊与索引双视图切换
  const [viewMode, setViewMode] = useState<'grid' | 'index'>('grid');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hoveredProject, setHoveredProject] = useState<(Project & { zhTitle: string }) | null>(null);
  const [failedHeroImages, setFailedHeroImages] = useState<Record<string, boolean>>({});

  // 索引模式跟随指针悬浮预览图板
  const previewX = useMotionValue(0);
  const previewY = useMotionValue(0);
  const springPreviewX = useSpring(previewX, { stiffness: 260, damping: 28, mass: 0.5 });
  const springPreviewY = useSpring(previewY, { stiffness: 260, damping: 28, mass: 0.5 });

  const handleIndexPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const cardW = 320;
    const cardH = 250;
    const maxX = Math.max(48, window.innerWidth - cardW - 24);
    const maxY = Math.max(68, window.innerHeight - cardH - 20);
    const desiredX = e.clientX + 28 > maxX ? e.clientX - cardW - 24 : e.clientX + 28;
    previewX.set(Math.max(48, Math.min(desiredX, maxX)));
    previewY.set(Math.max(68, Math.min(e.clientY - 120, maxY)));
  };

  // 将 27 个原有空间项目完整叠加纯中文呈现层，不删改原数据与图片数组
  const localizedProjects = useMemo(
    () => PROJECTS.map((raw) => ({ raw, zh: getLocalizedProject(raw) })),
    []
  );

  const categories = useMemo(
    () => [
      { key: 'all', en: 'ALL', label: `全部项目 (${PROJECTS.length})` },
      {
        key: 'commercial',
        en: 'COMMERCIAL',
        label: `商业地产活化 (${PROJECTS.filter((p) => p.categoryKey === 'commercial').length})`,
      },
      {
        key: 'brand',
        en: 'BRAND & FASHION',
        label: `品牌/快消/时尚 (${PROJECTS.filter((p) => p.categoryKey === 'brand').length})`,
      },
      {
        key: 'exhibition',
        en: 'EXHIBITION',
        label: `展览展厅 (${PROJECTS.filter((p) => p.categoryKey === 'exhibition').length})`,
      },
      {
        key: 'event',
        en: 'EVENT',
        label: `活动 (${PROJECTS.filter((p) => p.categoryKey === 'event').length})`,
      },
      {
        key: 'virtual',
        en: 'CROSS-MEDIA',
        label: `跨界内容 (${PROJECTS.filter((p) => p.categoryKey === 'virtual').length})`,
      },
    ],
    []
  );

  // 支持按分类与中英文关键词双向检索
  const filteredProjects = useMemo(() => {
    return localizedProjects
      .filter(({ raw, zh }) => {
        if (selectedCategory !== 'all' && raw.categoryKey !== selectedCategory) {
          return false;
        }
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase().trim();
          const searchable = [
            zh.title,
            zh.client,
            zh.location,
            zh.categoryName,
            ...zh.tags,
            raw.title,
            raw.client,
            raw.location,
            raw.categoryName,
            ...raw.tags,
          ]
            .join(' ')
            .toLowerCase();
          if (!searchable.includes(query)) {
            return false;
          }
        }
        return true;
      })
      .map(({ zh }) => zh);
  }, [localizedProjects, selectedCategory, searchQuery]);

  return (
    <section id="works" className="relative bg-[#E5E9EC] text-[#111315] min-h-screen">
      {/* =================================================================
          顶部出版物卷首栏（1px 网格分割，零圆角）
          ================================================================= */}
      <div className="border-b border-[rgba(17,19,21,0.14)] monograph-grid-light">
        <div className="px-6 sm:px-10 lg:px-12 py-4 border-b border-[rgba(17,19,21,0.14)] flex items-center justify-between bg-[#E5E9EC]/85">
          <div className="flex items-center gap-2.5 mono-label text-[#4A5056]">
            <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 inline-block shrink-0" />
            <span>SPATIAL ARCHIVE // 2019–2026</span>
          </div>
          <span className="mono-label text-[#111315]">
            {String(filteredProjects.length).padStart(2, '0')} / {String(PROJECTS.length).padStart(2, '0')} PLATES
          </span>
        </div>

        <Reveal className="px-6 sm:px-10 lg:px-12 py-12 sm:py-16 flex flex-col xl:flex-row xl:items-end justify-between gap-10">
          <div className="space-y-4 max-w-2xl">
            <div className="flex items-baseline gap-4 flex-wrap">
              <h1 className="font-serif-sc font-extralight text-[42px] sm:text-[56px] lg:text-[66px] leading-[1.15] tracking-[0.04em] text-[#111315]">
                空间项目
              </h1>
              <span className="font-editorial font-light text-lg sm:text-xl text-[#4A5056]">
                Spatial Archive
              </span>
            </div>
            <p className="monograph-prose max-w-[580px] text-[#4A5056]">
              <CjkText
                text="涵盖商业地产活化、品牌快消时尚、展览展厅、活动与跨界内容的完整实景档案。点击任意项目可展开高清图集与落地拆解。"
                minTailChars={5}
              />
            </p>
          </div>

          {/* 检索框与双视图切换（严格零圆角、1px 细线） */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[240px] sm:min-w-[270px]">
              <Search className="w-3.5 h-3.5 text-[#4A5056] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索项目、甲方或城市..."
                className="w-full pl-9 pr-8 py-2.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] text-[12.5px] text-[#111315] placeholder-[#4A5056]/60 focus:outline-none focus:border-[#111315] font-sans-sc tracking-[0.04em] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4A5056] hover:text-[#111315] text-xs font-mono cursor-pointer px-1"
                  aria-label="清空搜索"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex items-center border border-[rgba(17,19,21,0.18)] bg-[#EEF1F3] font-mono text-[10.5px] uppercase tracking-[0.08em]">
              <button
                type="button"
                onClick={() => {
                  setViewMode('grid');
                  setHoveredProject(null);
                }}
                className={`flex items-center gap-1.5 px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 border-r border-[rgba(17,19,21,0.14)] ${
                  viewMode === 'grid'
                    ? 'bg-[#32F2EC] text-[#111315] font-medium'
                    : 'text-[#4A5056] hover:bg-[#FFFFFF] hover:text-[#111315]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="font-sans-sc text-[11.5px] normal-case tracking-[0.04em]">画廊视图</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('index')}
                className={`flex items-center gap-1.5 px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'index'
                    ? 'bg-[#32F2EC] text-[#111315] font-medium'
                    : 'text-[#4A5056] hover:bg-[#FFFFFF] hover:text-[#111315]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span className="font-sans-sc text-[11.5px] normal-case tracking-[0.04em]">索引列表</span>
              </button>
            </div>
          </div>
        </Reveal>

        {/* 6 项分类筛选标签栏（纯 1px 网格条，保留全部分类与计数） */}
        <div
          role="tablist"
          aria-label="空间项目分类筛选"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-t border-[rgba(17,19,21,0.14)] bg-[#DCE2E6]/65"
        >
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-4 py-3.5 text-left border-r border-b lg:border-b-0 border-[rgba(17,19,21,0.14)] last:border-r-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#32F2EC] text-[#111315]'
                    : 'bg-transparent text-[#4A5056] hover:bg-[#EEF1F3] hover:text-[#111315]'
                }`}
              >
                <div className="mono-label text-[9.5px] opacity-70">{cat.en}</div>
                <div className="font-sans-sc text-[12px] font-normal mt-0.5 whitespace-nowrap">
                  {cat.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================
          主展陈区：画廊视图（完整保留原 Bento 节奏） / 索引列表
          ================================================================= */}
      <div className="px-6 sm:px-10 lg:px-12 py-10 sm:py-14 max-w-[1640px] mx-auto">
        <AnimatePresence mode="wait">
          {viewMode === 'grid' && (
            <motion.div
              key={`grid-${selectedCategory}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: STUDIO_EASE }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8"
            >
              {filteredProjects.map((p, index) => {
                const isLarge = index === 0 || index === 5;
                const plateNumber = String(index + 1).padStart(2, '0');
                return (
                  <motion.article
                    key={p.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.08 }}
                    transition={{ duration: 0.45, delay: Math.min(index * 0.035, 0.2), ease: STUDIO_EASE }}
                    onClick={() => onOpenProject(p.id)}
                    className={`group relative border border-[rgba(17,19,21,0.16)] hover:border-[#111315] transition-colors duration-300 cursor-pointer flex flex-col justify-between bg-[#FFFFFF] ${
                      isLarge ? 'md:col-span-2' : 'col-span-1'
                    }`}
                  >
                    {/* 主视觉摄影画框（零圆角，静态低饱和，悬停还原实景色彩） */}
                    <div
                      className={`relative w-full overflow-hidden bg-[#CBD2D8] border-b border-[rgba(17,19,21,0.14)] ${
                        isLarge ? 'aspect-[16/9]' : 'aspect-[16/10]'
                      }`}
                    >
                      {!failedHeroImages[p.id] ? (
                        <img
                          src={p.heroImage}
                          alt={p.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (p.fallbackHeroImage && !e.currentTarget.src.endsWith(p.fallbackHeroImage)) {
                              e.currentTarget.src = p.fallbackHeroImage;
                            } else {
                              setFailedHeroImages((prev) => ({ ...prev, [p.id]: true }));
                            }
                          }}
                          className="w-full h-full object-cover object-center grayscale-[28%] contrast-[1.04] group-hover:grayscale-0 group-hover:scale-[1.03] transition-all duration-700 ease-out"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col justify-between p-6 select-none bg-[#DCE2E6] monograph-grid-fine-light">
                          <div className="flex items-center justify-between mono-label text-[10px] text-[#4A5056]">
                            <span>{p.categoryName}</span>
                            <span>{p.location}</span>
                          </div>
                          <div className="my-auto text-center space-y-2">
                            <span className="mono-label text-[10px] text-[#4A5056] block">
                              SPATIAL PLATE {plateNumber}
                            </span>
                            <h4 className="font-serif-sc text-xl sm:text-2xl text-[#111315] font-light">
                              <CjkText text={p.title} />
                            </h4>
                            <span className="text-[11px] font-sans-sc text-[#4A5056]">
                              {p.client}
                            </span>
                          </div>
                          <div className="mono-label text-[10px] text-[#4A5056] flex items-center justify-between">
                            <span>尺度 · {p.specs.scale}</span>
                            <span>{p.year}</span>
                          </div>
                        </div>
                      )}

                      {/* 顶部信息展签切片（高斯模糊透底 + 纯白锐角签） */}
                      <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="px-2.5 py-1 bg-[#FFFFFF]/92 backdrop-blur-[10px] border border-[rgba(17,19,21,0.18)] font-sans-sc text-[10.5px] leading-none text-[#111315] truncate max-w-full">
                            {p.categoryName}
                          </span>
                          <span className="px-2.5 py-1 bg-[#E5E9EC]/82 backdrop-blur-[10px] border border-[rgba(17,19,21,0.16)] font-sans-sc text-[10.5px] leading-none text-[#111315] truncate max-w-[170px] sm:max-w-[210px]">
                            {p.client}
                          </span>
                        </div>

                        <div className="shrink-0 whitespace-nowrap flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFFFF]/92 backdrop-blur-[10px] border border-[rgba(17,19,21,0.18)] font-mono text-[10px] leading-none text-[#111315]">
                          <ImageIcon className="w-3 h-3 text-[#111315]" />
                          <span>{p.gallery.length} 图版</span>
                        </div>
                      </div>

                      {/* 悬停右下角荧光青定位角标 */}
                      <div
                        aria-hidden="true"
                        className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#32F2EC] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      />
                    </div>

                    {/* 展签文字信息区（纯白画册纸感 + 1px 结构细线） */}
                    <div className="p-5 sm:p-7 flex-1 flex flex-col justify-between gap-5 bg-[#FFFFFF] group-hover:bg-[#EEF1F3]/50 transition-colors">
                      <div>
                        <div className="flex items-center justify-between gap-3 mono-label text-[10px] text-[#4A5056] mb-2.5">
                          <span className="truncate font-sans-sc text-[11px] normal-case tracking-[0.04em]">
                            NO.{plateNumber} · {p.location}
                          </span>
                          <span className="shrink-0 text-[#111315] font-medium px-1.5 py-0.5 bg-[#E5E9EC] group-hover:bg-[#32F2EC] transition-colors">
                            {p.year}
                          </span>
                        </div>
                        <h3 className="font-serif-sc text-[20px] sm:text-[23px] font-light text-[#111315] tracking-[0.03em] leading-[1.35]">
                          <CjkText text={p.title} minTailChars={4} />
                        </h3>
                        <p className="mt-2.5 monograph-prose text-[12.5px] text-[#4A5056] line-clamp-2">
                          <CjkText text={`「${p.hook}」`} minTailChars={4} />
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[rgba(17,19,21,0.12)] flex items-end justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <span className="block mono-label text-[9.5px] text-[#4A5056] mb-1">
                            ROLE // 担任角色
                          </span>
                          <p className="font-sans-sc text-[12px] leading-[1.7] text-[#111315]/78">
                            <CjkText text={p.role} minTailChars={4} />
                          </p>
                        </div>
                        <span className="w-8 h-8 border border-[rgba(17,19,21,0.18)] group-hover:border-[#111315] group-hover:bg-[#32F2EC] flex items-center justify-center shrink-0 transition-colors">
                          <ArrowUpRight className="w-4 h-4 text-[#111315]" />
                        </span>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </motion.div>
          )}

          {/* ==================== 视图模式 2：出版物索引目录 + 跟随悬浮预览 ==================== */}
          {viewMode === 'index' && (
            <motion.div
              key={`index-${selectedCategory}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: STUDIO_EASE }}
              onMouseMove={handleIndexPointerMove}
              onMouseLeave={() => setHoveredProject(null)}
              className="relative flex flex-col w-full border-t border-[rgba(17,19,21,0.16)] bg-[#EEF1F3]/60"
            >
              {filteredProjects.map((p, i) => {
                const num = String(i + 1).padStart(2, '0');
                const isHovered = p.id === hoveredProject?.id;
                const matchesRole = p.perspectiveCategory === activeRole;

                return (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.36, delay: Math.min(i * 0.02, 0.18), ease: STUDIO_EASE }}
                    onMouseEnter={() => setHoveredProject(p)}
                    onClick={() => onOpenProject(p.id)}
                    className={`group relative flex flex-col md:flex-row md:items-center justify-between px-4 sm:px-6 py-6 sm:py-8 border-b border-[rgba(17,19,21,0.14)] cursor-pointer transition-all duration-200 ${
                      isHovered ? 'bg-[#FFFFFF] pl-6 sm:pl-9' : 'hover:bg-[#FFFFFF]/70'
                    }`}
                  >
                    {/* 左侧荧光青悬停标尺条 */}
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 inset-y-0 w-[3px] transition-colors ${
                        isHovered ? 'bg-[#32F2EC]' : 'bg-transparent'
                      }`}
                    />

                    <div className="flex items-baseline gap-5 sm:gap-9 min-w-0">
                      <span className="font-mono text-xs text-[#4A5056] group-hover:text-[#111315] shrink-0">
                        {num}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-3">
                          <h3 className="font-serif-sc text-xl sm:text-3xl font-light text-[#111315] tracking-[0.03em] leading-snug">
                            <CjkText text={p.title} minTailChars={4} />
                          </h3>
                          {matchesRole && (
                            <span
                              className="hidden sm:inline-block w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 shrink-0"
                              title="精选代表项目"
                            />
                          )}
                        </div>
                        <div className="mt-1.5 text-[11.5px] font-sans-sc text-[#4A5056] flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span>{p.client}</span>
                          <span className="text-[rgba(17,19,21,0.25)]">·</span>
                          <span>{p.location}</span>
                          <span className="text-[rgba(17,19,21,0.25)]">·</span>
                          <span className="font-mono text-[10.5px]">{p.gallery.length} PLATES</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 md:mt-0 flex items-center justify-between md:justify-end gap-5 text-xs text-[#4A5056] shrink-0">
                      <span className="font-sans-sc text-[12px] text-[#111315]/80">{p.categoryName}</span>
                      <span className="text-[rgba(17,19,21,0.22)]">/</span>
                      <span className="font-mono text-[11px] text-[#111315]">{p.year}</span>
                      <div className="w-8 h-8 border border-[rgba(17,19,21,0.2)] flex items-center justify-center group-hover:border-[#111315] group-hover:bg-[#32F2EC] text-[#111315] transition-colors">
                        <ArrowUpRight className="w-4 h-4" />
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              {/* 桌面端悬浮跟随锐角预览展板 */}
              <AnimatePresence>
                {hoveredProject && !failedHeroImages[hoveredProject.id] && (
                  <motion.div
                    aria-hidden="true"
                    style={{ x: springPreviewX, y: springPreviewY }}
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: 0.18, ease: STUDIO_EASE }}
                    className="hidden lg:block fixed top-0 left-0 z-30 w-80 overflow-hidden border border-[#111315] bg-[#FFFFFF] pointer-events-none"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#CBD2D8]">
                      <img
                        src={hoveredProject.heroImage}
                        alt={hoveredProject.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="px-3.5 py-2.5 bg-[#FFFFFF] border-t border-[rgba(17,19,21,0.14)] flex items-center justify-between font-mono text-[10px] text-[#111315]">
                      <span className="truncate pr-2 font-sans-sc text-[11px]">{hoveredProject.location}</span>
                      <span className="px-1.5 py-0.5 bg-[#32F2EC] text-[#111315] font-medium shrink-0">
                        {hoveredProject.gallery.length} 图版
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 空搜索结果提示 */}
        {filteredProjects.length === 0 && (
          <div className="py-24 text-center border border-[rgba(17,19,21,0.14)] bg-[#EEF1F3]">
            <p className="monograph-prose text-[#4A5056]">
              <CjkText text="未检索到匹配的空间项目档案。" />
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="mt-5 px-6 py-2.5 bg-[#32F2EC] border border-[#111315] text-[11px] font-mono uppercase tracking-[0.12em] text-[#111315] hover:bg-[#111315] hover:text-[#32F2EC] cursor-pointer transition-colors"
            >
              RESET FILTERS · 重置筛选
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
