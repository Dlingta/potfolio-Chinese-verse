import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUpRight, Play, X, Maximize2, Check } from 'lucide-react';
import { AI_ARTIFACTS, AiArtifact, AiCategoryKey } from '../data/aiLabData';
import { EditorialTypewriter, STUDIO_EASE } from './MotionPrimitives';
import { CjkText } from './CjkText';

interface AiLabPageProps {
  initialArtifactId?: string | null;
  onClearInitialArtifact?: () => void;
}

type FilterKey = 'all' | AiCategoryKey;

const FILTERS: { key: FilterKey; en: string; label: string }[] = [
  { key: 'all', en: 'ALL', label: '全部 (04)' },
  { key: 'workflow', en: 'WORKFLOW', label: '空间工作流 (02)' },
  { key: 'empathy', en: 'EMPATHY', label: '日常共情 (02)' },
];

export function AiLabPage({
  initialArtifactId,
  onClearInitialArtifact,
}: AiLabPageProps) {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedArtifact, setSelectedArtifact] = useState<AiArtifact | null>(null);
  const [activeMediaMode, setActiveMediaMode] = useState<'video' | number>('video');
  const [zoomedShot, setZoomedShot] = useState<string | null>(null);
  const [liveToast, setLiveToast] = useState<string | null>(null);

  // 若从首页直接点击进入指定造物，自动打开策展人检视台
  useEffect(() => {
    if (initialArtifactId) {
      const target = AI_ARTIFACTS.find((a) => a.id === initialArtifactId);
      if (target) {
        setSelectedArtifact(target);
        setActiveMediaMode('video');
      }
      onClearInitialArtifact?.();
    }
  }, [initialArtifactId, onClearInitialArtifact]);

  // 键盘 ESC 关闭抽屉或全屏截图
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomedShot) {
          setZoomedShot(null);
        } else if (selectedArtifact) {
          setSelectedArtifact(null);
        }
      }
    };
    if (selectedArtifact || zoomedShot) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedArtifact, zoomedShot]);

  const hoveredArtifact = AI_ARTIFACTS.find((a) => a.id === hoveredId) ?? null;

  const openDrawer = (artifact: AiArtifact) => {
    setSelectedArtifact(artifact);
    setActiveMediaMode('video');
    setZoomedShot(null);
  };

  // 计算每件展品在“筛选调光”与“美术馆悬停追光”下的透明度（不重排布局）
  const getExhibitOpacity = (artifact: AiArtifact) => {
    if (hoveredId) {
      return hoveredId === artifact.id ? 1 : 0.35;
    }
    if (activeFilter !== 'all') {
      return artifact.category === activeFilter ? 1 : 0.25;
    }
    return 1;
  };

  const handleOpenLive = (artifact: AiArtifact) => {
    if (!artifact.liveUrl || artifact.liveUrl.includes('.demo.local')) {
      setLiveToast(`「${artifact.name}」在线体验链接可在 src/data/aiLabData.ts 中配置替换`);
      window.setTimeout(() => setLiveToast(null), 3200);
      return;
    }
    window.open(artifact.liveUrl, '_blank', 'noopener,noreferrer');
  };

  const [item01, item02, item03, item04] = AI_ARTIFACTS;

  return (
    <div className="relative min-h-screen bg-[#E5E9EC] text-[#111315] overflow-x-clip">
      {/* 极细建筑制图网格底纹 */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 monograph-grid-light z-0"
      />

      {/* 背景柔和环境色层（悬停不同展品时以极轻纸面晕染响应） */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <div
          className="w-[65vw] h-[65vw] max-w-[880px] max-h-[880px] blur-[140px] transition-colors duration-[600ms] ease-out"
          style={{
            backgroundColor: hoveredArtifact
              ? hoveredArtifact.auraColor
              : 'rgba(50, 242, 236, 0.05)',
          }}
        />
      </div>

      {/* 顶部卷首栏 */}
      <div className="relative z-10 border-b border-[rgba(17,19,21,0.14)] bg-[#E5E9EC]/82 backdrop-blur-[6px]">
        <div className="px-6 sm:px-10 lg:px-12 py-4 border-b border-[rgba(17,19,21,0.14)] flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5 mono-label text-[#111315]">
            <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 animate-slow-breathe inline-block shrink-0" />
            <span>策展人实验台 // AI UTILITY WORKBENCH</span>
          </div>
          <span className="mono-label text-[#4A5056] hidden sm:inline">
            EXHIBITION BENCH · 04 SPECIMENS
          </span>
        </div>

        <header className="px-6 sm:px-10 lg:px-12 py-12 sm:py-16 flex flex-col xl:flex-row xl:items-end justify-between gap-10 max-w-[1640px] mx-auto">
          <div className="space-y-5 max-w-2xl min-w-0">
            {/* 严格按逗号两行断行 + 顺序打字循环，杜绝孤字 */}
            <h1 className="font-serif-sc font-extralight text-[clamp(32px,4vw,60px)] leading-[1.2] tracking-[0.04em] text-[#111315]">
              <EditorialTypewriter
                lines={['从 70 米地标，', '到 6 英寸工具。']}
                charDelayMs={135}
                holdMs={3000}
                loop={true}
              />
            </h1>
            <p className="monograph-prose max-w-[540px] text-[#4A5056]">
              <CjkText
                text="把做建筑与空间策展的方法论带进个人数字造物：一边为空间团队消除排期与尺度踏勘摩擦，一边为日常与家庭留出松弛呼吸的缝隙。"
                minTailChars={5}
              />
            </p>
          </div>

          {/* 调光筛选开关（点击不重排布局，仅调光聚光，零圆角） */}
          <div
            role="group"
            aria-label="实验台展品调光筛选"
            className="grid grid-cols-3 sm:inline-flex items-stretch border border-[rgba(17,19,21,0.18)] bg-[#EEF1F3] divide-x divide-[rgba(17,19,21,0.14)] shrink-0"
          >
            {FILTERS.map((f) => {
              const active = activeFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setActiveFilter(f.key)}
                  className={`px-3 sm:px-4 py-3 text-left transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#32F2EC] text-[#111315]'
                      : 'bg-transparent text-[#4A5056] hover:bg-[#FFFFFF] hover:text-[#111315]'
                  }`}
                >
                  <div className="mono-label text-[9.5px] opacity-70">{f.en}</div>
                  <div className="font-sans-sc text-[11.5px] sm:text-[12px] font-normal mt-0.5">{f.label}</div>
                </button>
              );
            })}
          </div>
        </header>
      </div>

      {/* ========================================================
          非对称 4 件套无边框实验台展陈（纯白锐角展签切片，零圆角）
          ======================================================== */}
      <div className="relative z-10 max-w-[1520px] mx-auto px-6 sm:px-10 lg:px-14 pt-16 sm:pt-24 pb-28 sm:pb-36">
        {/* 四角测绘十字准星（+） */}
        <span
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute top-6 left-6 font-mono text-xs text-[#111315]/28 select-none"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute top-6 right-6 font-mono text-xs text-[#111315]/28 select-none"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute bottom-8 left-6 font-mono text-xs text-[#111315]/28 select-none"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute bottom-8 right-6 font-mono text-xs text-[#111315]/28 select-none"
        >
          +
        </span>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-20 lg:gap-y-28 lg:gap-x-12 items-start">
          {/* 01 / 项目排期小工具 V2.0（左上，16:9 端正横板，底贴荧光青/炭黑标尺线） */}
          <div className="lg:col-span-7">
            <article
              onMouseEnter={() => setHoveredId(item01.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => openDrawer(item01)}
              style={{
                opacity: getExhibitOpacity(item01),
                transform:
                  hoveredId === item01.id
                    ? 'rotate(0deg) scale(1.015) translateY(-4px)'
                    : 'rotate(0deg) scale(1)',
              }}
              className="group cursor-pointer transition-all duration-500 ease-out will-change-transform"
            >
              <div className="flex items-center justify-between mono-label text-[10.5px] mb-3 text-[#4A5056]">
                <span className="inline-flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-[#32F2EC] text-[#111315] font-medium">
                    {item01.index}
                  </span>
                  <span>// {item01.categoryLabel}</span>
                </span>
                <span>{item01.aspectLabel} · 0.0°</span>
              </div>

              <div className="relative aspect-[16/9] w-full overflow-hidden border border-[rgba(17,19,21,0.2)] group-hover:border-[#111315] bg-[#CBD2D8] transition-colors">
                <img
                  src={item01.media.coverImage}
                  alt={item01.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3.5 left-3.5 px-3 py-1 bg-[#E5E9EC]/78 backdrop-blur-[12px] border border-[rgba(17,19,21,0.18)] mono-label text-[9.5px] text-[#111315]">
                  SPECIMEN 01 / GANTT ENGINE
                </div>
              </div>

              {/* 底贴建筑刻度标尺线 */}
              <div className="relative pt-2">
                <div className="h-[2px] w-full bg-[#111315] relative">
                  <div className="absolute inset-y-0 left-0 w-1/3 bg-[#32F2EC]" />
                </div>
                <div className="flex items-center justify-between font-mono text-[10px] text-[#4A5056] pt-1.5 select-none">
                  <span>| 00</span>
                  <span>| W04</span>
                  <span>| W08</span>
                  <span>| W12</span>
                  <span className="text-[#111315]">| 开幕节点</span>
                </div>
              </div>

              {/* 纯白锐角展签切片 */}
              <div className="mt-4 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] group-hover:border-[#111315] p-5 sm:p-6 flex items-start justify-between gap-6 transition-colors">
                <div className="space-y-2">
                  <h2 className="font-serif-sc font-light text-[22px] sm:text-[28px] text-[#111315] leading-snug">
                    <CjkText text={item01.name} />
                  </h2>
                  <p className="monograph-prose text-[#4A5056] max-w-xl">
                    <CjkText text={item01.oneLiner} minTailChars={5} />
                  </p>
                </div>
                <span className="mt-1 px-3 py-1.5 bg-[#EEF1F3] group-hover:bg-[#32F2EC] border border-[rgba(17,19,21,0.18)] inline-flex items-center gap-1.5 mono-label text-[10px] text-[#111315] shrink-0 transition-colors">
                  <span>INSPECT</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </article>
          </div>

          {/* 02 / 尺度原型 · AR 1:1 校准仪（右上，向下错位 80px，9:16 微倾 +1.5deg，四角 AR 测绘折角） */}
          <div className="lg:col-span-5 lg:mt-[80px] flex justify-center lg:justify-end">
            <article
              onMouseEnter={() => setHoveredId(item02.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => openDrawer(item02)}
              style={{
                opacity: getExhibitOpacity(item02),
                transform:
                  hoveredId === item02.id
                    ? 'rotate(0deg) scale(1.015) translateY(-4px)'
                    : `rotate(${item02.tiltDeg}deg) scale(1)`,
              }}
              className="group w-full max-w-[360px] cursor-pointer transition-all duration-500 ease-out will-change-transform"
            >
              <div className="flex items-center justify-between mono-label text-[10.5px] mb-3 text-[#4A5056]">
                <span className="inline-flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-[#32F2EC] text-[#111315] font-medium">
                    {item02.index}
                  </span>
                  <span>// {item02.categoryLabel}</span>
                </span>
                <span>{item02.aspectLabel} · 1:1 标定</span>
              </div>

              {/* 9:16 画框 + 四角锐利测绘取景折角 */}
              <div className="relative p-2.5">
                <span aria-hidden="true" className="absolute top-0 left-0 w-4 h-4 border-t-[2px] border-l-[2px] border-[#111315] group-hover:border-[#32F2EC] transition-colors" />
                <span aria-hidden="true" className="absolute top-0 right-0 w-4 h-4 border-t-[2px] border-r-[2px] border-[#111315] group-hover:border-[#32F2EC] transition-colors" />
                <span aria-hidden="true" className="absolute bottom-0 left-0 w-4 h-4 border-b-[2px] border-l-[2px] border-[#111315] group-hover:border-[#32F2EC] transition-colors" />
                <span aria-hidden="true" className="absolute bottom-0 right-0 w-4 h-4 border-b-[2px] border-r-[2px] border-[#111315] group-hover:border-[#32F2EC] transition-colors" />

                <div className="relative aspect-[9/16] w-full overflow-hidden border border-[rgba(17,19,21,0.2)] group-hover:border-[#111315] bg-[#CBD2D8] transition-colors">
                  <img
                    src={item02.media.coverImage}
                    alt={item02.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="pointer-events-none absolute bottom-3 left-3 right-3 px-3 py-1.5 bg-[#FFFFFF]/92 backdrop-blur-[10px] border border-[rgba(17,19,21,0.18)] flex items-center justify-between mono-label text-[9.5px] text-[#111315]">
                    <span>SCALE 1:1</span>
                    <span className="px-1.5 py-0.5 bg-[#32F2EC]">AR LOCKED</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] group-hover:border-[#111315] p-5 space-y-2 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-serif-sc font-light text-[21px] text-[#111315] leading-snug">
                    <CjkText text={item02.name} />
                  </h2>
                  <ArrowUpRight className="w-4 h-4 text-[#111315] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
                <p className="monograph-prose text-[#4A5056]">
                  <CjkText text={item02.oneLiner} minTailChars={5} />
                </p>
              </div>
            </article>
          </div>

          {/* 03 / 花息 · PetalBreath（左下，向右缩进，9:16 微倾 -2deg，柔和鼠尾草绿呼吸薄雾） */}
          <div className="lg:col-span-6 lg:pl-14 flex justify-center lg:justify-start">
            <article
              onMouseEnter={() => setHoveredId(item03.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => openDrawer(item03)}
              style={{
                opacity: getExhibitOpacity(item03),
                transform:
                  hoveredId === item03.id
                    ? 'rotate(0deg) scale(1.015) translateY(-4px)'
                    : `rotate(${item03.tiltDeg}deg) scale(1)`,
              }}
              className="group relative w-full max-w-[350px] cursor-pointer transition-all duration-500 ease-out will-change-transform"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 bg-[#8FA998]/24 blur-[44px] animate-sage-breathe -z-10"
              />

              <div className="flex items-center justify-between mono-label text-[10.5px] mb-3 text-[#4A5056]">
                <span className="inline-flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-[#111315] text-[#FFFFFF] font-medium">
                    {item03.index}
                  </span>
                  <span>// {item03.categoryLabel}</span>
                </span>
                <span>{item03.aspectLabel} · 呼吸节律</span>
              </div>

              <div className="relative aspect-[9/16] w-full overflow-hidden border border-[rgba(17,19,21,0.2)] group-hover:border-[#111315] bg-[#DCE2E6] transition-colors">
                <img
                  src={item03.media.coverImage}
                  alt={item03.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3 px-2.5 py-1 bg-[#FFFFFF]/88 backdrop-blur-[10px] border border-[rgba(17,19,21,0.16)] mono-label text-[9.5px] text-[#111315]">
                  SPECIMEN 03 / BREATH
                </div>
              </div>

              <div className="mt-4 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] group-hover:border-[#111315] p-5 space-y-2 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-serif-sc font-light text-[21px] text-[#111315] leading-snug">
                    <CjkText text={item03.name} />
                  </h2>
                  <ArrowUpRight className="w-4 h-4 text-[#111315] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
                <p className="monograph-prose text-[#4A5056]">
                  <CjkText text={item03.oneLiner} minTailChars={5} />
                </p>
              </div>
            </article>
          </div>

          {/* 04 / 登陆手帐 · Baby Planet Diary（右下，向上错位 60px，9:16 微倾 +2deg，背面压手写喂养纸条贴片） */}
          <div className="lg:col-span-6 lg:-mt-[60px] flex justify-center lg:justify-end lg:pr-8">
            <article
              onMouseEnter={() => setHoveredId(item04.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => openDrawer(item04)}
              style={{
                opacity: getExhibitOpacity(item04),
                transform:
                  hoveredId === item04.id
                    ? 'rotate(0deg) scale(1.015) translateY(-4px)'
                    : `rotate(${item04.tiltDeg}deg) scale(1)`,
              }}
              className="group relative w-full max-w-[350px] cursor-pointer transition-all duration-500 ease-out will-change-transform"
            >
              <div className="flex items-center justify-between mono-label text-[10.5px] mb-3 text-[#4A5056]">
                <span className="inline-flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-[#111315] text-[#FFFFFF] font-medium">
                    {item04.index}
                  </span>
                  <span>// {item04.categoryLabel}</span>
                </span>
                <span>{item04.aspectLabel} · 午夜星空</span>
              </div>

              <div className="relative">
                {/* 主画框 */}
                <div className="relative z-10 aspect-[9/16] w-full overflow-hidden border border-[rgba(17,19,21,0.2)] group-hover:border-[#111315] bg-[#141A2B] transition-colors">
                  <img
                    src={item04.media.coverImage}
                    alt={item04.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="pointer-events-none absolute bottom-3 left-3 right-3 px-3 py-1.5 bg-[#FFFFFF]/92 backdrop-blur-[10px] border border-[rgba(17,19,21,0.18)] flex items-center justify-between mono-label text-[9.5px] text-[#111315]">
                    <span className="font-sans-sc normal-case text-[10.5px]">AI 视觉识字</span>
                    <span className="px-1.5 py-0.5 bg-[#32F2EC] font-sans-sc normal-case text-[10px]">
                      纸条 → 星轨手帐
                    </span>
                  </div>
                </div>

                {/* 前景“手写喂养纸条”展签贴片：置于画面左侧前景，文字 100% 完整可读，绝不被主图遮挡或被右边缘裁切 */}
                <div
                  aria-hidden="true"
                  className="hidden sm:flex flex-col justify-between absolute bottom-16 -left-10 xl:-left-20 w-[156px] bg-[#FFFFFF] text-[#111315] border border-[rgba(17,19,21,0.26)] p-3.5 -rotate-[3deg] transition-transform duration-500 ease-out group-hover:-translate-x-2 group-hover:rotate-0 z-20"
                >
                  <div className="space-y-1.5 border-b border-dashed border-[rgba(17,19,21,0.2)] pb-2.5">
                    <div className="flex items-center justify-between">
                      <span className="mono-label text-[9px] text-[#4A5056]">FIELD NOTE</span>
                      <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/35" />
                    </div>
                    <div className="font-serif-sc text-[11.5px] leading-[1.55] text-[#111315]">
                      03:15 配方奶 90ml
                      <br />
                      05:40 换尿布 · 安睡
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="px-1.5 py-0.5 bg-[#32F2EC] font-sans-sc text-[9.5px] font-normal text-[#111315]">
                      手写纸条样本
                    </span>
                    <span className="w-1.5 h-1.5 bg-[#111315]" />
                  </div>
                </div>
              </div>

              <div className="mt-4 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] group-hover:border-[#111315] p-5 space-y-2 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-serif-sc font-light text-[21px] text-[#111315] leading-snug">
                    <CjkText text={item04.name} />
                  </h2>
                  <ArrowUpRight className="w-4 h-4 text-[#111315] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
                <p className="monograph-prose text-[#4A5056]">
                  <CjkText text={item04.oneLiner} minTailChars={5} />
                </p>
              </div>
            </article>
          </div>
        </div>
      </div>

      {/* ========================================================
          策展人检视台（Specimen Drawer — 出版物冷银灰纸感，严格零圆角）
          ======================================================== */}
      <AnimatePresence>
        {selectedArtifact && (
          <div className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              onClick={() => setSelectedArtifact(null)}
              className="absolute inset-0 bg-[#111315]/55 backdrop-blur-sm"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={`策展人检视台：${selectedArtifact.name}`}
              initial={{ opacity: 0, x: 40, y: 16 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, x: 40, y: 16 }}
              transition={{ duration: 0.32, ease: STUDIO_EASE }}
              className="relative z-10 w-full md:w-[88vw] max-w-[1440px] h-[92vh] md:h-full bg-[#E5E9EC] text-[#111315] border-t md:border-t-0 md:border-l border-[rgba(17,19,21,0.22)] flex flex-col overflow-hidden"
            >
              {/* 抽屉顶部栏 */}
              <div className="h-[56px] px-5 sm:px-8 border-b border-[rgba(17,19,21,0.14)] bg-[#EEF1F3] flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-3 mono-label text-[10.5px] text-[#4A5056] min-w-0">
                  <span className="px-2 py-0.5 bg-[#32F2EC] text-[#111315] font-medium shrink-0">
                    SPECIMEN {selectedArtifact.index}
                  </span>
                  <span aria-hidden="true" className="text-[rgba(17,19,21,0.28)]">/</span>
                  <span className="truncate font-sans-sc normal-case text-[13px] font-normal text-[#111315]">
                    {selectedArtifact.name}
                  </span>
                  <span className="hidden sm:inline text-[rgba(17,19,21,0.28)]">·</span>
                  <span className="hidden sm:inline font-sans-sc normal-case text-[12px] text-[#4A5056] shrink-0">
                    {selectedArtifact.categoryLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedArtifact(null)}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#111315] hover:bg-[#32F2EC] text-[#FFFFFF] hover:text-[#111315] border border-[#111315] mono-label text-[10px] transition-colors cursor-pointer shrink-0"
                >
                  <span>CLOSE · 关闭</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 抽屉主体：左 55% 媒体检视 + 右 45% 独立滚动深度文案 */}
              <div className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
                {/* 左侧 55%：演示视窗 + 底部 4 格胶片条 */}
                <div className="w-full md:w-[55%] md:h-full border-b md:border-b-0 md:border-r border-[rgba(17,19,21,0.14)] bg-[#DCE2E6] monograph-grid-fine-light p-5 sm:p-8 flex flex-col justify-between gap-5">
                  <div className="relative flex-1 min-h-[280px] sm:min-h-[360px] flex items-center justify-center border border-[rgba(17,19,21,0.16)] bg-[#E5E9EC]/90 overflow-hidden p-4 sm:p-6">
                    {activeMediaMode === 'video' ? (
                      selectedArtifact.media.videoUrl ? (
                        <video
                          src={selectedArtifact.media.videoUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <div className="relative w-full h-full flex flex-col items-center justify-center gap-4">
                          <div
                            onClick={() => setZoomedShot(selectedArtifact.media.coverImage)}
                            className={`relative overflow-hidden border border-[rgba(17,19,21,0.2)] cursor-zoom-in ${
                              selectedArtifact.orientation === 'landscape'
                                ? 'w-full max-w-xl aspect-[16/9]'
                                : 'h-full max-h-[420px] aspect-[9/16]'
                            }`}
                          >
                            <img
                              src={selectedArtifact.media.coverImage}
                              alt={selectedArtifact.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-[#111315]/20 flex items-center justify-center">
                              <div className="px-4 py-2 bg-[#FFFFFF]/95 border border-[#111315] flex items-center gap-2.5 mono-label text-[10px] text-[#111315]">
                                <Play className="w-3.5 h-3.5 text-[#111315]" />
                                <span className="font-sans-sc normal-case text-[12px]">静音循环演示预留位</span>
                              </div>
                            </div>
                          </div>
                          <p className="font-mono text-[10.5px] text-[#4A5056] text-center max-w-md">
                            <CjkText text={selectedArtifact.media.videoPlaceholderHint} />
                          </p>
                        </div>
                      )
                    ) : (
                      (() => {
                        const shot = selectedArtifact.media.screenshots[activeMediaMode];
                        return (
                          <div className="relative w-full h-full flex flex-col items-center justify-center gap-3">
                            <div
                              onClick={() => setZoomedShot(shot.url)}
                              className={`relative overflow-hidden border border-[rgba(17,19,21,0.2)] cursor-zoom-in ${
                                shot.ratio === '16:9'
                                  ? 'w-full max-w-xl aspect-[16/9]'
                                  : 'h-full max-h-[420px] aspect-[9/16]'
                              }`}
                            >
                              <img
                                src={shot.url}
                                alt={shot.caption}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setZoomedShot(shot.url);
                                }}
                                className="absolute top-3 right-3 p-2 bg-[#FFFFFF] border border-[#111315] text-[#111315] hover:bg-[#32F2EC] cursor-pointer transition-colors"
                                aria-label="全屏放大截图"
                              >
                                <Maximize2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="font-sans-sc text-[12px] text-[#4A5056] text-center max-w-lg">
                              <CjkText text={shot.caption} minTailChars={5} />
                            </p>
                          </div>
                        );
                      })()
                    )}
                  </div>

                  {/* 底部胶片条 */}
                  <div className="space-y-2.5 shrink-0">
                    <div className="flex items-center justify-between mono-label text-[10px] text-[#4A5056]">
                      <span>MEDIA STRIP · 点击切换或放大检视</span>
                      <span className="text-[#111315]">
                        {activeMediaMode === 'video'
                          ? 'DEMO VIDEO SLOT'
                          : `SHOT 0${activeMediaMode + 1} / 03`}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveMediaMode('video')}
                        className={`relative aspect-[16/10] overflow-hidden border transition-all cursor-pointer text-left ${
                          activeMediaMode === 'video'
                            ? 'border-[#111315] ring-2 ring-[#32F2EC]'
                            : 'border-[rgba(17,19,21,0.18)] opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={selectedArtifact.media.coverImage}
                          alt="演示视频预览"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover brightness-80"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-[#111315]/25">
                          <Play className="w-3.5 h-3.5 text-[#32F2EC]" />
                        </div>
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-[#FFFFFF]/90 font-mono text-[9px] leading-none text-[#111315]">
                          DEMO
                        </span>
                      </button>

                      {selectedArtifact.media.screenshots.map((shot, idx) => (
                        <button
                          key={shot.caption}
                          type="button"
                          onClick={() => setActiveMediaMode(idx)}
                          className={`relative aspect-[16/10] overflow-hidden border transition-all cursor-pointer text-left ${
                            activeMediaMode === idx
                              ? 'border-[#111315] ring-2 ring-[#32F2EC]'
                              : 'border-[rgba(17,19,21,0.18)] opacity-65 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={shot.url}
                            alt={shot.caption}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-[#FFFFFF]/90 font-mono text-[9px] leading-none text-[#111315]">
                            0{idx + 1}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 右侧 45%：独立滚动展示完整中文深度文案（纯白展签质感） */}
                <div className="w-full md:w-[45%] md:h-full md:overflow-y-auto custom-scroll bg-[#FFFFFF] p-6 sm:p-10 flex flex-col justify-between gap-10">
                  <div className="space-y-8">
                    <div className="space-y-3 border-b border-[rgba(17,19,21,0.14)] pb-6">
                      <div className="mono-label text-[10px] text-[#4A5056] flex items-center gap-2">
                        <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 inline-block" />
                        <span>
                          {selectedArtifact.index} // {selectedArtifact.categoryLabel} · {selectedArtifact.aspectLabel}
                        </span>
                      </div>
                      <h2 className="font-serif-sc font-light text-[28px] sm:text-[34px] text-[#111315] leading-snug">
                        <CjkText text={selectedArtifact.name} />
                      </h2>
                      <p className="monograph-prose text-[#4A5056]">
                        <CjkText text={selectedArtifact.subtitle} minTailChars={5} />
                      </p>
                    </div>

                    <section className="space-y-2.5">
                      <h3 className="mono-label text-[10px] text-[#4A5056]">
                        01 / 出发点 · ORIGIN
                      </h3>
                      <p className="monograph-prose text-[#111315]/82">
                        <CjkText text={selectedArtifact.dossier.origin} minTailChars={5} />
                      </p>
                    </section>

                    <section className="space-y-2.5 pt-6 border-t border-[rgba(17,19,21,0.12)]">
                      <h3 className="mono-label text-[10px] text-[#4A5056]">
                        02 / 解决的痛点 · FRICTION
                      </h3>
                      <p className="monograph-prose text-[#111315]/82">
                        <CjkText text={selectedArtifact.dossier.painPoint} minTailChars={5} />
                      </p>
                    </section>

                    <section className="space-y-3 pt-6 border-t border-[rgba(17,19,21,0.12)]">
                      <h3 className="mono-label text-[10px] text-[#111315] flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/30 inline-block" />
                        <span>03 / 核心亮点 · HIGHLIGHTS</span>
                      </h3>
                      <ul className="space-y-3">
                        {selectedArtifact.dossier.highlights.map((point, idx) => (
                          <li
                            key={point}
                            className="flex items-baseline gap-3 monograph-prose text-[#111315]/84"
                          >
                            <span className="font-mono text-[10.5px] text-[#4A5056] shrink-0">
                              0{idx + 1}
                            </span>
                            <span>
                              <CjkText text={point} minTailChars={5} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <div className="pt-6 border-t border-[rgba(17,19,21,0.12)] bg-[#EEF1F3] p-4 space-y-2 text-[12px] font-sans-sc text-[#4A5056]">
                      <div>
                        <span className="mono-label text-[10px] text-[#4A5056] mr-2">STACK //</span>
                        <span className="text-[#111315]">
                          <CjkText text={selectedArtifact.dossier.stack} />
                        </span>
                      </div>
                      <div>
                        <span className="mono-label text-[10px] text-[#4A5056] mr-2">STATUS //</span>
                        <span className="text-[#111315]">
                          <CjkText text={selectedArtifact.dossier.status} />
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 底部操作：荧光青核心 CTA */}
                  <div className="pt-6 border-t border-[rgba(17,19,21,0.14)] space-y-3">
                    <button
                      type="button"
                      onClick={() => handleOpenLive(selectedArtifact)}
                      className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 bg-[#32F2EC] hover:bg-[#111315] text-[#111315] hover:text-[#32F2EC] border border-[#111315] mono-label text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      <span>{selectedArtifact.liveLabel} · LAUNCH DEMO</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>

                    <AnimatePresence>
                      {liveToast && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="flex items-center gap-2 text-[11.5px] font-sans-sc text-[#111315] bg-[#EEF1F3] border border-[#111315] px-3.5 py-2.5"
                        >
                          <Check className="w-3.5 h-3.5 text-[#111315] shrink-0" />
                          <span><CjkText text={liveToast} /></span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* 全屏截图放大灯箱 */}
      <AnimatePresence>
        {zoomedShot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomedShot(null)}
            className="fixed inset-0 z-[60] bg-[#111315]/95 backdrop-blur-xl p-6 flex items-center justify-center cursor-zoom-out"
          >
            <button
              type="button"
              onClick={() => setZoomedShot(null)}
              className="absolute top-6 right-6 px-4 py-2 bg-[#FFFFFF]/10 hover:bg-[#32F2EC] border border-white/25 mono-label text-[10px] text-[#FFFFFF] hover:text-[#111315] cursor-pointer transition-colors"
            >
              CLOSE · 关闭放大 ✕
            </button>
            <img
              src={zoomedShot}
              alt="放大截图"
              referrerPolicy="no-referrer"
              className="max-h-[88vh] max-w-[92vw] object-contain border border-white/20"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
