import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PROJECTS } from '../data/portfolioData';
import { getLocalizedProject } from '../data/spatialChinese';
import { STUDIO_EASE } from './MotionPrimitives';
import { CjkText } from './CjkText';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  ZoomIn,
  Compass,
  Layers,
  Clock,
} from 'lucide-react';

interface ProjectModalProps {
  projectId: string | null;
  onClose: () => void;
  onSelectProject: (id: string) => void;
}

interface PlateDefinition {
  index: number;
  label: string;
  category: string;
  tagline: string;
}

const FALLBACK_PLATES: PlateDefinition[] = [
  { index: 0, label: '主实景图', category: '现场摄影', tagline: '项目主视觉实景归档' },
  { index: 1, label: '立面结构', category: '空间剖面', tagline: '形态结构与标高系统' },
  { index: 2, label: '动线规划', category: '场地分析', tagline: '步行流线与广场分区' },
  { index: 3, label: '灯光系统', category: '光影编排', tagline: '昼夜光效与灯具矩阵' },
  { index: 4, label: '材质构造', category: '细部节点', tagline: '材料选型与构造节点' },
];

export function ProjectModal({ projectId, onClose, onSelectProject }: ProjectModalProps) {
  const currentIndex = PROJECTS.findIndex((p) => p.id === projectId);
  const rawProject = PROJECTS[currentIndex];

  const project = useMemo(
    () => (rawProject ? getLocalizedProject(rawProject) : undefined),
    [rawProject]
  );

  const prevProject = useMemo(
    () => (currentIndex > 0 ? getLocalizedProject(PROJECTS[currentIndex - 1]) : null),
    [currentIndex]
  );
  const nextProject = useMemo(
    () =>
      currentIndex >= 0 && currentIndex < PROJECTS.length - 1
        ? getLocalizedProject(PROJECTS[currentIndex + 1])
        : null,
    [currentIndex]
  );

  const hasPhotoGallery = Boolean(project?.gallery && project.gallery.length > 0);

  const activePlates: PlateDefinition[] =
    hasPhotoGallery && project?.gallery
      ? project.gallery.map((_, idx) => ({
          index: idx,
          label: `图版 ${String(idx + 1).padStart(2, '0')}`,
          category: project.categoryName,
          tagline: `${project.title} · 实景档案图版 ${String(idx + 1).padStart(2, '0')}`,
        }))
      : FALLBACK_PLATES;

  const totalPlates = activePlates.length;

  const [selectedPlateIndex, setSelectedPlateIndex] = useState<number>(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setSelectedPlateIndex(0);
    setLightboxIndex(null);
    setFailedImages({});
  }, [projectId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
        } else {
          onClose();
        }
      } else if (lightboxIndex !== null && project) {
        if (e.key === 'ArrowLeft') {
          setLightboxIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : totalPlates - 1));
        } else if (e.key === 'ArrowRight') {
          setLightboxIndex((prev) => (prev !== null && prev < totalPlates - 1 ? prev + 1 : 0));
        }
      } else if (lightboxIndex === null) {
        if (e.key === 'ArrowLeft' && currentIndex > 0) {
          onSelectProject(PROJECTS[currentIndex - 1].id);
        } else if (e.key === 'ArrowRight' && currentIndex < PROJECTS.length - 1) {
          onSelectProject(PROJECTS[currentIndex + 1].id);
        }
      }
    };

    if (projectId) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [projectId, currentIndex, lightboxIndex, project, totalPlates, onClose, onSelectProject]);

  if (!project) return null;

  const handleHeroPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedPlateIndex((prev) => (prev > 0 ? prev - 1 : totalPlates - 1));
  };

  const handleHeroNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedPlateIndex((prev) => (prev < totalPlates - 1 ? prev + 1 : 0));
  };

  const activePlate = activePlates[selectedPlateIndex] || activePlates[0];
  const activePlateUrl =
    (hasPhotoGallery && project.gallery[selectedPlateIndex]?.url) || project.heroImage;
  const activeFallbackUrl =
    (hasPhotoGallery && project.gallery[selectedPlateIndex]?.fallbackUrl) ||
    project.fallbackHeroImage;
  const hasPhotoForSelectedPlate = hasPhotoGallery
    ? Boolean(project.gallery[selectedPlateIndex]) && !failedImages[selectedPlateIndex]
    : selectedPlateIndex === 0 && !failedImages[0];

  const renderFallbackBlueprint = (plateIdx: number) => (
    <div className="w-full h-full relative flex flex-col justify-between p-8 sm:p-12 select-none overflow-hidden bg-[#DCE2E6] monograph-grid-light text-[#111315]">
      <div className="flex items-center justify-between mono-label text-[10.5px] text-[#4A5056] border-b border-[rgba(17,19,21,0.14)] pb-4">
        <span>
          PLATE #{String(plateIdx + 1).padStart(2, '0')} · {project.categoryName}
        </span>
        <span>
          {project.location} · {project.year}
        </span>
      </div>
      <div className="my-auto text-center space-y-3 max-w-2xl mx-auto">
        <div className="mono-label text-[10px] text-[#4A5056]">ARCHITECTURAL PLATE</div>
        <h3 className="font-serif-sc font-extralight text-2xl sm:text-4xl text-[#111315]">
          <CjkText text={project.title} />
        </h3>
        <p className="monograph-prose text-[#4A5056]">
          <CjkText text={project.hook} />
        </p>
      </div>
      <div className="flex items-center justify-between mono-label text-[10px] text-[#4A5056] border-t border-[rgba(17,19,21,0.14)] pt-4">
        <span>CLIENT · {project.client}</span>
        <span>LI CHENSHU ARCHIVE</span>
      </div>
    </div>
  );

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: STUDIO_EASE }}
        className="fixed inset-0 z-50 overflow-y-auto bg-[#E5E9EC] text-[#111315] custom-scroll"
      >
        {/* 顶部出版物固定栏（零圆角、1px 细线） */}
        <header className="sticky top-0 z-40 w-full h-[56px] flex items-center justify-between px-5 sm:px-10 bg-[#E5E9EC]/95 backdrop-blur-md border-b border-[rgba(17,19,21,0.14)]">
          <div className="flex items-center gap-3 mono-label text-[10.5px] text-[#4A5056] min-w-0">
            <span className="px-2 py-0.5 bg-[#32F2EC] text-[#111315] font-medium shrink-0">
              ARCHIVE NO.{String(currentIndex + 1).padStart(2, '0')}
            </span>
            <span className="text-[rgba(17,19,21,0.28)]">/</span>
            <span className="text-[#111315] font-sans-sc normal-case text-[13px] font-normal truncate">
              {project.title}
            </span>
            <span className="hidden md:inline text-[rgba(17,19,21,0.25)]">·</span>
            <span className="text-[#4A5056] font-sans-sc normal-case text-[12px] hidden md:inline truncate">
              {project.client}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center border border-[rgba(17,19,21,0.18)] bg-[#EEF1F3]">
              <button
                type="button"
                onClick={() => prevProject && onSelectProject(prevProject.id)}
                disabled={!prevProject}
                className={`p-2 border-r border-[rgba(17,19,21,0.14)] transition-colors ${
                  prevProject
                    ? 'hover:bg-[#32F2EC] text-[#111315] cursor-pointer'
                    : 'opacity-25 cursor-not-allowed text-[#4A5056]'
                }`}
                title="上一个项目（键盘左方向键）"
                aria-label="上一个项目"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => nextProject && onSelectProject(nextProject.id)}
                disabled={!nextProject}
                className={`p-2 transition-colors ${
                  nextProject
                    ? 'hover:bg-[#32F2EC] text-[#111315] cursor-pointer'
                    : 'opacity-25 cursor-not-allowed text-[#4A5056]'
                }`}
                title="下一个项目（键盘右方向键）"
                aria-label="下一个项目"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-2 px-4 py-2 bg-[#111315] hover:bg-[#32F2EC] text-[#FFFFFF] hover:text-[#111315] border border-[#111315] mono-label text-[10px] transition-colors cursor-pointer"
            >
              <span>CLOSE · 关闭</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* PART 1：全景实景图版展示区 */}
        <section className="w-full relative bg-[#CBD2D8] border-b border-[rgba(17,19,21,0.16)] overflow-hidden group">
          <div
            onClick={() => setLightboxIndex(selectedPlateIndex)}
            className="w-full h-[52vh] sm:h-[66vh] lg:h-[74vh] min-h-[380px] max-h-[840px] relative cursor-zoom-in overflow-hidden select-none"
            title="点击全屏高清灯箱检视"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${project.id}-${selectedPlateIndex}`}
                initial={{ opacity: 0, scale: 1.015 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.28, ease: STUDIO_EASE }}
                className="w-full h-full"
              >
                {hasPhotoForSelectedPlate ? (
                  <img
                    key={activePlateUrl}
                    src={activePlateUrl}
                    alt={activePlate.tagline}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      if (activeFallbackUrl && !e.currentTarget.src.endsWith(activeFallbackUrl)) {
                        e.currentTarget.src = activeFallbackUrl;
                      } else {
                        setFailedImages((prev) => ({ ...prev, [selectedPlateIndex]: true }));
                      }
                    }}
                    className="w-full h-full object-cover object-center group-hover:scale-[1.015] transition-transform duration-700 ease-out"
                  />
                ) : (
                  renderFallbackBlueprint(selectedPlateIndex)
                )}
              </motion.div>
            </AnimatePresence>

            {/* 左上角毛玻璃分类展签 */}
            <div className="absolute top-5 left-5 sm:left-10 flex items-center gap-2">
              <span className="font-sans-sc text-[11px] leading-none text-[#111315] px-3 py-1.5 bg-[#E5E9EC]/82 backdrop-blur-[12px] border border-[rgba(17,19,21,0.2)]">
                {project.categoryName} · {project.client}
              </span>
            </div>

            {/* 右上角全屏放大按钮 */}
            <div className="absolute top-5 right-5 sm:right-10 flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(selectedPlateIndex);
                }}
                className="flex items-center gap-2 px-3.5 py-1.5 bg-[#FFFFFF]/92 hover:bg-[#32F2EC] backdrop-blur-[12px] border border-[rgba(17,19,21,0.22)] text-[#111315] mono-label text-[10px] transition-colors cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline font-sans-sc normal-case text-[11px]">放大高清图版</span>
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 左右锐角切换箭头 */}
            <button
              type="button"
              onClick={handleHeroPrev}
              className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 p-3 sm:p-3.5 bg-[#FFFFFF]/88 hover:bg-[#32F2EC] border border-[rgba(17,19,21,0.22)] text-[#111315] transition-all cursor-pointer opacity-0 group-hover:opacity-100"
              aria-label="上一张图版"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleHeroNext}
              className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 p-3 sm:p-3.5 bg-[#FFFFFF]/88 hover:bg-[#32F2EC] border border-[rgba(17,19,21,0.22)] text-[#111315] transition-all cursor-pointer opacity-0 group-hover:opacity-100"
              aria-label="下一张图版"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* 底部纯白锐角展签切片 + 图版页码 */}
            <div className="absolute bottom-5 left-5 sm:left-10 right-5 sm:right-10 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3 pointer-events-none">
              <div className="max-w-2xl bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] px-4 py-3">
                <div className="mono-label text-[9.5px] text-[#4A5056] flex items-center gap-2 mb-1">
                  <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/30 inline-block" />
                  <span>
                    PLATE {String(selectedPlateIndex + 1).padStart(2, '0')} // {project.categoryName}
                  </span>
                </div>
                <div className="font-sans-sc text-[12px] leading-snug text-[#111315]">
                  <CjkText text={activePlate.tagline} minTailChars={4} />
                </div>
              </div>

              <div className="shrink-0 whitespace-nowrap mono-label text-[10.5px] text-[#111315] bg-[#FFFFFF] border border-[rgba(17,19,21,0.2)] px-3.5 py-2">
                {String(selectedPlateIndex + 1).padStart(2, '0')} / {String(totalPlates).padStart(2, '0')} PLATES
              </div>
            </div>
          </div>
        </section>

        {/* 缩略图胶片条（保留全部实景图集点击切换，零圆角） */}
        <div className="w-full bg-[#DCE2E6] border-b border-[rgba(17,19,21,0.14)] px-5 sm:px-10 py-5">
          <div className="max-w-[1500px] mx-auto">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2.5 mono-label text-[10px] text-[#111315]">
                <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 inline-block" />
                <span>VISUAL CONTACT SHEET · 实景视觉档案（共 {totalPlates} 张）</span>
              </div>
              <div className="font-sans-sc text-[11px] text-[#4A5056] hidden sm:flex items-center gap-2">
                <ZoomIn className="w-3.5 h-3.5 text-[#111315]" />
                <span>点击缩略图切换，点击主图可全屏放大检视</span>
              </div>
            </div>

            <div
              className={`grid gap-2.5 sm:gap-3 ${
                totalPlates === 5
                  ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
                  : totalPlates === 6 || totalPlates === 12 || totalPlates === 18
                  ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-6'
                  : totalPlates === 8
                  ? 'grid-cols-2 sm:grid-cols-4 md:grid-cols-8'
                  : totalPlates === 9
                  ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-9'
                  : totalPlates === 10
                  ? 'grid-cols-2 sm:grid-cols-5 md:grid-cols-10'
                  : totalPlates <= 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : 'grid-cols-2 sm:grid-cols-4 md:grid-cols-7'
              }`}
            >
              {activePlates.map((p, idx) => {
                const isSelected = selectedPlateIndex === idx;
                const thumbPhoto = hasPhotoGallery && project.gallery[idx] ? project.gallery[idx] : null;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedPlateIndex(idx)}
                    className={`group/thumb relative overflow-hidden border transition-all duration-200 aspect-[16/10] bg-[#CBD2D8] cursor-pointer text-left ${
                      isSelected
                        ? 'border-[#111315] ring-2 ring-[#32F2EC]'
                        : 'border-[rgba(17,19,21,0.18)] opacity-75 hover:opacity-100 hover:border-[#111315]'
                    }`}
                    title={`图版 ${idx + 1}`}
                  >
                    {(thumbPhoto || idx === 0) && !failedImages[idx] ? (
                      <img
                        key={thumbPhoto ? thumbPhoto.url : project.heroImage}
                        src={thumbPhoto ? thumbPhoto.url : project.heroImage}
                        alt={`${project.title} 图版 ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const fb =
                            thumbPhoto?.fallbackUrl ||
                            (idx === 0 ? project.fallbackHeroImage : undefined);
                          if (fb && !e.currentTarget.src.endsWith(fb)) {
                            e.currentTarget.src = fb;
                          } else {
                            setFailedImages((prev) => ({ ...prev, [idx]: true }));
                          }
                        }}
                        className="w-full h-full object-cover object-center group-hover/thumb:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full p-2 flex flex-col justify-between bg-[#E5E9EC] monograph-grid-fine-light">
                        <span className="font-mono text-[9px] text-[#111315]">#{idx + 1}</span>
                        <span className="font-sans-sc text-[9px] text-[#4A5056] truncate">{p.label}</span>
                      </div>
                    )}
                    <div
                      className={`absolute top-1 left-1 font-mono text-[9px] px-1.5 py-0.5 leading-none border border-[rgba(17,19,21,0.2)] ${
                        isSelected ? 'bg-[#32F2EC] text-[#111315]' : 'bg-[#FFFFFF]/90 text-[#111315]'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 深度档案正文区（保留 8 段式完整叙事结构，全量 CjkText 防孤字） */}
        <article className="max-w-[1500px] mx-auto px-5 sm:px-10 py-12 sm:py-16">
          {/* 标题与元信息 */}
          <div className="border-b border-[rgba(17,19,21,0.16)] pb-8">
            <h1 className="font-serif-sc font-extralight text-[34px] sm:text-[48px] lg:text-[56px] text-[#111315] tracking-[0.04em] leading-[1.2]">
              <CjkText text={project.title} minTailChars={4} />
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 mono-label text-[11px] text-[#4A5056]">
              <span className="text-[#111315] font-medium">{project.year}</span>
              <span className="text-[rgba(17,19,21,0.25)]">/</span>
              <span className="font-sans-sc normal-case text-[12.5px] text-[#111315]">{project.location}</span>
              <span className="text-[rgba(17,19,21,0.25)]">/</span>
              <span className="font-sans-sc normal-case text-[12.5px] text-[#111315]">{project.client}</span>
              <span className="text-[rgba(17,19,21,0.25)]">/</span>
              <span className="px-2 py-0.5 bg-[#32F2EC] text-[#111315] font-sans-sc normal-case text-[12px]">
                {project.role}
              </span>
            </div>
          </div>

          {/* 核心切入 */}
          <div className="py-9 sm:py-12 border-b border-[rgba(17,19,21,0.14)]">
            <div className="mono-label text-[10px] text-[#4A5056] flex items-center gap-2 mb-3">
              <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 inline-block" />
              <span>CURATORIAL THESIS // 核心切入</span>
            </div>
            <p className="font-serif-sc font-light text-[22px] sm:text-[30px] lg:text-[34px] text-[#111315] leading-[1.48] max-w-5xl">
              <CjkText text={`「${project.hook}」`} minTailChars={5} />
            </p>
          </div>

          {/* 背景 / 策略与执行 / 现场成果 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-[rgba(17,19,21,0.14)]">
            <div className="lg:col-span-4 py-9 lg:pr-8 space-y-4">
              <div className="mono-label text-[10px] text-[#4A5056] pb-2.5 border-b border-[rgba(17,19,21,0.14)] flex items-center justify-between">
                <span className="text-[#111315]">01 / 项目背景</span>
                <span>CONTEXT</span>
              </div>
              <p className="monograph-prose text-[#111315]/78">
                <CjkText text={project.background} minTailChars={5} />
              </p>
            </div>

            <div className="lg:col-span-5 py-9 lg:px-8 border-t lg:border-t-0 lg:border-l border-[rgba(17,19,21,0.14)] space-y-4 bg-[#EEF1F3]/70">
              <div className="mono-label text-[10px] text-[#111315] pb-2.5 border-b border-[rgba(17,19,21,0.14)] flex items-center justify-between">
                <span className="inline-flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/30 inline-block" />
                  02 / 策略与执行
                </span>
                <span className="text-[#4A5056]">EXECUTION</span>
              </div>
              <p className="monograph-prose text-[#111315]/86">
                <CjkText text={project.whatIDid} minTailChars={5} />
              </p>
            </div>

            <div className="lg:col-span-3 py-9 lg:pl-8 border-t lg:border-t-0 lg:border-l border-[rgba(17,19,21,0.14)] space-y-5">
              <div className="mono-label text-[10px] text-[#4A5056] pb-2.5 border-b border-[rgba(17,19,21,0.14)] flex items-center justify-between">
                <span className="text-[#111315]">03 / 现场成果</span>
                <span>OUTCOME</span>
              </div>
              <p className="monograph-prose text-[#111315]">
                <CjkText text={project.outcome} minTailChars={5} />
              </p>

              {/* 纯白锐角技术参数展签 */}
              <div className="p-4 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] space-y-2.5 font-sans-sc text-[12px] text-[#4A5056]">
                <div className="mono-label text-[9.5px] text-[#4A5056] pb-2 border-b border-[rgba(17,19,21,0.12)]">
                  SPECIFICATIONS
                </div>
                <div className="flex items-start gap-2.5">
                  <Compass className="w-3.5 h-3.5 text-[#111315] mt-1 shrink-0" />
                  <span><CjkText text={project.specs.scale} /></span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Layers className="w-3.5 h-3.5 text-[#111315] mt-1 shrink-0" />
                  <span><CjkText text={project.specs.medium} /></span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="w-3.5 h-3.5 text-[#111315] mt-1 shrink-0" />
                  <span><CjkText text={project.specs.duration} /></span>
                </div>
              </div>
            </div>
          </div>

          {/* 索引关键词 */}
          <div className="py-6 flex flex-wrap items-center gap-3 border-b border-[rgba(17,19,21,0.14)]">
            <span className="mono-label text-[10px] text-[#4A5056] mr-2">INDEX TAGS //</span>
            {project.tags.map((tag, idx) => (
              <span key={tag} className="inline-flex items-center gap-3">
                <span className="font-sans-sc text-[12px] text-[#111315]">{tag}</span>
                {idx < project.tags.length - 1 && (
                  <span className="text-[rgba(17,19,21,0.22)]">·</span>
                )}
              </span>
            ))}
          </div>

          {/* 上下项目切换 */}
          <div className="pt-10 pb-12 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-6">
            {prevProject ? (
              <button
                type="button"
                onClick={() => onSelectProject(prevProject.id)}
                className="flex items-center gap-3.5 px-5 py-3.5 border border-[rgba(17,19,21,0.16)] bg-[#EEF1F3] hover:bg-[#FFFFFF] hover:border-[#111315] transition-colors group cursor-pointer text-left"
              >
                <ChevronLeft className="w-4 h-4 text-[#111315] group-hover:-translate-x-0.5 transition-transform shrink-0" />
                <div>
                  <div className="mono-label text-[9.5px] text-[#4A5056]">PREVIOUS WORK</div>
                  <div className="font-serif-sc font-light text-[16px] text-[#111315] mt-0.5">
                    {prevProject.title}
                  </div>
                </div>
              </button>
            ) : (
              <div />
            )}

            {nextProject ? (
              <button
                type="button"
                onClick={() => onSelectProject(nextProject.id)}
                className="flex items-center justify-end gap-3.5 px-5 py-3.5 border border-[rgba(17,19,21,0.16)] bg-[#EEF1F3] hover:bg-[#FFFFFF] hover:border-[#111315] transition-colors group cursor-pointer text-right"
              >
                <div>
                  <div className="mono-label text-[9.5px] text-[#4A5056]">NEXT WORK</div>
                  <div className="font-serif-sc font-light text-[16px] text-[#111315] mt-0.5">
                    {nextProject.title}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#111315] group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>
            ) : (
              <div />
            )}
          </div>
        </article>
      </motion.div>

      {/* 全屏高清灯箱（深炭黑暗房衬底，零圆角 + 荧光青选中框） */}
      {lightboxIndex !== null && (
        <div
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-[60] bg-[#111315]/96 backdrop-blur-xl p-4 sm:p-6 lg:p-8 flex flex-col justify-between items-center select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-7xl flex justify-between items-center text-[#E5E9EC] mono-label text-[10.5px] pb-3 border-b border-white/15"
          >
            <div className="flex items-center gap-3">
              <span className="px-2 py-0.5 bg-[#32F2EC] text-[#111315] font-medium">
                PLATE {String(lightboxIndex + 1).padStart(2, '0')} / {String(totalPlates).padStart(2, '0')}
              </span>
              <span className="font-sans-sc normal-case text-[13px] text-[#E5E9EC]">
                {project.title}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="flex items-center gap-2 px-4 py-1.5 bg-[#FFFFFF]/10 hover:bg-[#32F2EC] text-[#FFFFFF] hover:text-[#111315] border border-white/20 cursor-pointer transition-colors"
            >
              <span>CLOSE</span>
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex-1 w-full max-w-7xl flex items-center justify-center my-4 overflow-hidden"
          >
            <button
              type="button"
              onClick={() =>
                setLightboxIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : totalPlates - 1))
              }
              className="absolute left-2 sm:left-4 z-10 p-3 bg-[#111315]/80 hover:bg-[#32F2EC] border border-white/25 text-[#FFFFFF] hover:text-[#111315] transition-colors cursor-pointer"
              aria-label="上一张"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() =>
                setLightboxIndex((prev) => (prev !== null && prev < totalPlates - 1 ? prev + 1 : 0))
              }
              className="absolute right-2 sm:right-4 z-10 p-3 bg-[#111315]/80 hover:bg-[#32F2EC] border border-white/25 text-[#FFFFFF] hover:text-[#111315] transition-colors cursor-pointer"
              aria-label="下一张"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="max-h-[74vh] w-full max-w-6xl h-full flex items-center justify-center overflow-hidden border border-white/15 bg-[#0C0E10]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`lb-${project.id}-${lightboxIndex}`}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: STUDIO_EASE }}
                  className="w-full h-full flex items-center justify-center"
                >
                  {(
                    hasPhotoGallery
                      ? Boolean(project.gallery[lightboxIndex]) && !failedImages[lightboxIndex]
                      : lightboxIndex === 0 && !failedImages[0]
                  ) ? (
                    <img
                      key={
                        hasPhotoGallery && project.gallery[lightboxIndex]
                          ? project.gallery[lightboxIndex].url
                          : project.heroImage
                      }
                      src={
                        hasPhotoGallery && project.gallery[lightboxIndex]
                          ? project.gallery[lightboxIndex].url
                          : project.heroImage
                      }
                      alt={`${project.title} 图版 ${lightboxIndex + 1}`}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const fb =
                          (hasPhotoGallery && project.gallery[lightboxIndex]?.fallbackUrl) ||
                          project.fallbackHeroImage;
                        if (fb && !e.currentTarget.src.endsWith(fb)) {
                          e.currentTarget.src = fb;
                        } else {
                          setFailedImages((prev) => ({ ...prev, [lightboxIndex]: true }));
                        }
                      }}
                      className="max-h-[72vh] max-w-[88vw] object-contain"
                    />
                  ) : (
                    renderFallbackBlueprint(lightboxIndex)
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-7xl flex flex-col items-center gap-3 pt-3 border-t border-white/15"
          >
            <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1 custom-scroll">
              {activePlates.map((_, tIdx) => {
                const lbThumb = hasPhotoGallery && project.gallery[tIdx] ? project.gallery[tIdx] : null;
                return (
                  <button
                    key={tIdx}
                    type="button"
                    onClick={() => {
                      setLightboxIndex(tIdx);
                      setSelectedPlateIndex(tIdx);
                    }}
                    className={`w-16 sm:w-20 h-11 overflow-hidden border transition-all cursor-pointer shrink-0 ${
                      lightboxIndex === tIdx
                        ? 'border-[#32F2EC] ring-1 ring-[#32F2EC]'
                        : 'border-white/20 opacity-50 hover:opacity-100'
                    }`}
                    title={`图版 ${tIdx + 1}`}
                  >
                    {(lbThumb || tIdx === 0) && !failedImages[tIdx] ? (
                      <img
                        src={lbThumb ? lbThumb.url : project.heroImage}
                        alt={`图版 ${tIdx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#181B1F] flex items-center justify-center font-mono text-[9px] text-[#32F2EC]">
                        #{tIdx + 1}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
