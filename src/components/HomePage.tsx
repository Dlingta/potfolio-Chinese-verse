import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PROJECTS } from '../data/portfolioData';
import { getLocalizedProject } from '../data/spatialChinese';
import { AI_ARTIFACTS } from '../data/aiLabData';
import { PageId } from './Navigation';
import {
  CountUpValue,
  EditorialTypewriter,
  Reveal,
  STUDIO_EASE,
} from './MotionPrimitives';
import { CjkText } from './CjkText';
import { assetUrl } from '../utils/assetUrl';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
  onOpenSpatialProject: (projectId: string) => void;
  onOpenAiArtifact: (artifactId: string) => void;
}

interface RoleDimension {
  id: string;
  index: string;
  tabCn: string;
  tabEn: string;
  kicker: string;
  /** 严格按逗号分行，彻底杜绝孤字折行 */
  headlineLines: string[];
  prose: string;
  slipCode: string;
  slipTitle: string;
  slipMeta: string;
  imageUrl: string;
  actionType: 'spatial' | 'ai';
  targetId: string;
  actionLabel: string;
}

const CORE_METRICS = [
  { value: '20+', en: 'DELIVERED', zh: '全流程落地项目' },
  { value: '80%', en: 'WIN RATE', zh: '招投标中标率' },
  { value: '10–20', en: 'TEAM LED', zh: '跨专业团队统筹' },
  { value: '5 YRS', en: 'PARTNER', zh: '设计总监与合伙人' },
];

/** 全量合作甲方与机构名录（完整展示所有已落地合作方，不遗漏） */
const ALL_CLIENTS_ROSTER = [
  '华润置地',
  '宜宾万象天地',
  '华润 · 杭州中心',
  '瑞安新天地',
  '武汉天地',
  '南京越城天地',
  '兴业太古汇',
  'BFC 外滩金融中心',
  '香港置地',
  '重庆星光 68',
  '新世界中国',
  '绿城集团',
  '华发集团',
  '万科',
  '长沙 IFS',
  'UCCA Lab',
  '厦门红点设计博物馆',
  '泰康美术馆',
  '茅台集团',
  'Burberry',
  'Lancôme 兰蔻',
  'Condé Nast Traveler 悦游',
  '上海时装周',
  '天猫国际',
  '阿里云',
  '聚划算',
  'OSUGA 大人糖',
  'StayReal',
  '第一财经 Yiyouth',
  '摩登天空',
  'Joyside 乐队',
  '武汉市文旅局',
];

/** 全部 25 个真实合作甲方品牌 Logo（复用原项目高精度 PNG，以黑墨印记融入冷银灰纸面） */
const CLIENT_LOGOS = [
  { src: '/assets/aistudio/character_01_8d383750.png', alt: 'EIN' },
  { src: '/assets/aistudio/character_02_abe5bfd4.png', alt: 'INXX' },
  { src: '/assets/aistudio/character_03_8af8a9ea.png', alt: '聚划算' },
  { src: '/assets/aistudio/character_04_cb7066b8.png', alt: '合作品牌 04' },
  { src: '/assets/aistudio/character_05_57818560.png', alt: '合作品牌 05' },
  { src: '/assets/aistudio/character_06_21ceb4d0.png', alt: '合作品牌 06' },
  { src: '/assets/aistudio/character_07_23aedc8d.png', alt: '合作品牌 07' },
  { src: '/assets/aistudio/character_08_252789b8.png', alt: '合作品牌 08' },
  { src: '/assets/aistudio/character_09_470f3249.png', alt: '合作品牌 09' },
  { src: '/assets/aistudio/character_10_1661666e.png', alt: '合作品牌 10' },
  { src: '/assets/aistudio/character_11_30809c7f.png', alt: '合作品牌 11' },
  { src: '/assets/aistudio/character_12_8cb2a633.png', alt: '合作品牌 12' },
  { src: '/assets/aistudio/character_13_61dcd049.png', alt: '合作品牌 13' },
  { src: '/assets/aistudio/character_14_c91e9199.png', alt: '合作品牌 14' },
  { src: '/assets/aistudio/character_15_443ce185.png', alt: '合作品牌 15' },
  { src: '/assets/aistudio/character_16_6f7cdbeb.png', alt: '合作品牌 16' },
  { src: '/assets/aistudio/character_17_9f37644b.png', alt: '合作品牌 17' },
  { src: '/assets/aistudio/character_18_f234578a.png', alt: '绿城集团' },
  { src: '/assets/aistudio/character_19_861374e7.png', alt: '兴业太古汇' },
  { src: '/assets/aistudio/character_20_fe2a5b9a.png', alt: '华发集团' },
  { src: '/assets/aistudio/character_21_ef1eb7b4.png', alt: 'UCCA' },
  { src: '/assets/aistudio/character_22_07cc934f.png', alt: '摩登天空' },
  { src: '/assets/aistudio/character_23_6a93823e.png', alt: '上海时装周' },
  { src: '/assets/aistudio/character_24_85bd1893.png', alt: 'BIE 别的' },
  { src: '/assets/aistudio/character_25_f99c0409.png', alt: '合作品牌 25' },
];

const HERO_SLIDE_MS = 4200;
const DIM_AUTOPLAY_MS = 5200;

export function HomePage({
  onNavigate,
  onOpenSpatialProject,
  onOpenAiArtifact,
}: HomePageProps) {
  const spatialProjects = useMemo(
    () => PROJECTS.map((p) => getLocalizedProject(p)),
    []
  );

  // Screen 1 主画幅黑白/低饱和度实景轮播
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  // Screen 2 四个角色维度全屏交互画布（支持点击切换 + 自动轮播，悬停暂停）
  const [activeDimIdx, setActiveDimIdx] = useState(0);
  const [dimPaused, setDimPaused] = useState(false);

  useEffect(() => {
    if (heroPaused) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % spatialProjects.length);
    }, HERO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [heroPaused, spatialProjects.length]);

  // 预加载下一张实景大图，避免在 Vercel CDN 弱网切换时出现灰屏闪烁
  useEffect(() => {
    const nextSlide = spatialProjects[(heroSlideIdx + 1) % spatialProjects.length];
    if (!nextSlide?.heroImage) return;
    const preload = new Image();
    preload.referrerPolicy = 'no-referrer';
    preload.src = nextSlide.heroImage;
  }, [heroSlideIdx, spatialProjects]);

  const currentHeroProject = spatialProjects[heroSlideIdx] ?? spatialProjects[0];

  // 四个角色维度配置：严格逢逗号断行，彻底避免孤字折行
  const roleDimensions: RoleDimension[] = useMemo(() => {
    const pOrchestration =
      spatialProjects.find((p) => p.id === 'yibin-slide') ?? spatialProjects[0];
    const pCuration =
      spatialProjects.find((p) => p.id === 'tiandi-of-lanterns') ?? spatialProjects[1];
    const pExperience =
      spatialProjects.find((p) => p.id === 'osuga-pop-up') ?? spatialProjects[2];
    const aiWorkbench = AI_ARTIFACTS[0];

    return [
      {
        id: 'orchestration',
        index: '01',
        tabCn: '项目统筹',
        tabEn: 'ORCHESTRATION',
        kicker: '01 // PROJECT ORCHESTRATION',
        headlineLines: ['于变数中，', '建立秩序。'],
        prose:
          '现实从不按完美的图纸推进。我擅长在多方焦虑与拉扯之间，听懂表象背后的真实诉求，让复杂的协作回归清晰的节奏，把野心交还给可落地的现实。',
        slipCode: 'SLIP 01 / FIELD ARCHIVE',
        slipTitle: pOrchestration.title,
        slipMeta: `${pOrchestration.location} · ${pOrchestration.year}`,
        imageUrl: pOrchestration.heroImage,
        actionType: 'spatial',
        targetId: pOrchestration.id,
        actionLabel: 'VIEW ARCHIVE →',
      },
      {
        id: 'curation',
        index: '02',
        tabCn: '空间策展',
        tabEn: 'CURATION',
        kicker: '02 // SPATIAL CURATION',
        headlineLines: ['走出抽象，', '回到具体的人。'],
        prose:
          '建筑训练容易让人沉迷于抽象的自我表达，但公共空间最终面对的是具体的人。我更在意尺度、光线与情绪的共振——让经过的人卸下距离感，在现场自然地停下来。',
        slipCode: 'SLIP 02 / PUBLIC FIELD',
        slipTitle: pCuration.title,
        slipMeta: `${pCuration.location} · ${pCuration.year}`,
        imageUrl: pCuration.heroImage,
        actionType: 'spatial',
        targetId: pCuration.id,
        actionLabel: 'VIEW ARCHIVE →',
      },
      {
        id: 'experience',
        index: '03',
        tabCn: '品牌体验',
        tabEn: 'EXPERIENCE',
        kicker: '03 // BRAND EXPERIENCE',
        headlineLines: ['以克制，', '消解防备。'],
        prose:
          '比起生硬的符号堆砌与宏大宣讲，我更相信润物细无声的场域力量。用有安全感的空间氛围与体贴的细节，卸下大众的心理防备，让品牌在不知不觉中完成抵达。',
        slipCode: 'SLIP 03 / BRAND SPACE',
        slipTitle: pExperience.title,
        slipMeta: `${pExperience.location} · ${pExperience.year}`,
        imageUrl: pExperience.heroImage,
        actionType: 'spatial',
        targetId: pExperience.id,
        actionLabel: 'VIEW ARCHIVE →',
      },
      {
        id: 'ai-utility',
        index: '04',
        tabCn: '实用造物',
        tabEn: 'AI UTILITY',
        kicker: '04 // AI UTILITY',
        headlineLines: ['让技术退后，', '让日常发生。'],
        prose:
          '我对 AI 与前沿技术的演进始终保持敏锐，乐于持续学习并迅速将其投入实践。但我相信，好的工具不该让人去迁就系统——把复杂的技术消化在背后，尊重人本来的习惯，才能切实提升工作与生活的效率。',
        slipCode: 'SLIP 04 / WORKBENCH',
        slipTitle: aiWorkbench.name,
        slipMeta: `${aiWorkbench.aspectLabel} · ${aiWorkbench.categoryLabel}`,
        imageUrl: aiWorkbench.media.coverImage,
        actionType: 'ai',
        targetId: aiWorkbench.id,
        actionLabel: 'OPEN WORKBENCH →',
      },
    ];
  }, [spatialProjects]);

  const activeDim = roleDimensions[activeDimIdx] ?? roleDimensions[0];

  // Screen 2 自动轮播：未悬停时每 5.2s 切换下一个维度，手动点击后自动重新计时
  useEffect(() => {
    if (dimPaused) return;
    const timer = window.setTimeout(() => {
      setActiveDimIdx((prev) => (prev + 1) % roleDimensions.length);
    }, DIM_AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [activeDimIdx, dimPaused, roleDimensions.length]);

  // 预加载四个维度的代表配图，确保自动轮播与切换瞬间无白屏闪烁
  useEffect(() => {
    roleDimensions.forEach((dim) => {
      if (!dim.imageUrl) return;
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = dim.imageUrl;
    });
  }, [roleDimensions]);

  const scrollToDimensions = () => {
    const el = document.getElementById('index-dimensions');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-[#E5E9EC] text-[#111315]">
      {/* =================================================================
          SCREEN 1 · 开场宣言（100vh，对角线打散排版，零圆角 1px 细线网格）
          ================================================================= */}
      <section className="relative min-h-[calc(100vh-56px)] flex flex-col justify-between border-b border-[rgba(17,19,21,0.14)] monograph-grid-light">
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
          {/* 左上象限：出版物眉标 + 顺序循环打字超大极细宋体主标题 */}
          <div className="lg:col-span-7 min-w-0 overflow-hidden flex flex-col justify-between p-6 sm:p-10 lg:p-12 lg:border-r border-[rgba(17,19,21,0.14)]">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[rgba(17,19,21,0.14)]">
              <span className="mono-label text-[#4A5056]">
                ISSUE 2026 · SHANGHAI // SPATIAL &amp; DIGITAL PRACTICE
              </span>
              <span className="mono-label text-[#111315]/50 hidden sm:inline">
                MONOGRAPH VOL. 01
              </span>
            </div>

            {/* 主标题：顺序循环播放「在场，且实用。」与英文副题上下对齐，全屏宽下绝不溢出裁切 */}
            <div className="py-12 sm:py-16 lg:py-20 space-y-6">
              <div className="flex flex-col gap-4">
                <h1 className="font-serif-sc font-extralight text-[clamp(38px,5vw,80px)] leading-[1.15] tracking-[0.04em] text-[#111315]">
                  <EditorialTypewriter
                    lines={['在场，且实用。']}
                    charDelayMs={175}
                    holdMs={2400}
                    loop={true}
                  />
                </h1>
                <div className="flex flex-col gap-1">
                  <span className="font-editorial font-light text-lg sm:text-xl text-[#4A5056] tracking-[0.04em]">
                    Present, and Practical.
                  </span>
                  <span className="mono-label text-[10px] text-[#111315]/55">
                    PRESENT, AND PRACTICAL.
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <span className="w-8 h-[2px] bg-[#32F2EC] inline-block" />
                <span className="h-[1px] flex-1 max-w-[260px] bg-[rgba(17,19,21,0.14)] inline-block" />
                <span className="mono-label text-[9.5px] text-[#4A5056]">
                  FIG. 00 — PROLOGUE
                </span>
              </div>
            </div>

            <div className="pt-6 border-t border-[rgba(17,19,21,0.14)] flex flex-wrap items-center gap-x-8 gap-y-2 mono-label text-[#4A5056]">
              <button
                type="button"
                onClick={() => onNavigate('spatial')}
                className="hover:text-[#111315] transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 bg-[#111315] inline-block" />
                <span>SPATIAL ARCHIVE ({spatialProjects.length})</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ai-lab')}
                className="hover:text-[#111315] transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/40 inline-block" />
                <span>AI WORKBENCH (04)</span>
              </button>
            </div>
          </div>

          {/* 右侧主象限：黑白/低饱和度实景大画幅轮播 + 纯白展签切片 + 右下角自述微排 */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-[#DCE2E6]/55">
            <div
              onMouseEnter={() => setHeroPaused(true)}
              onMouseLeave={() => setHeroPaused(false)}
              className="relative flex-1 min-h-[340px] sm:min-h-[420px] border-b border-[rgba(17,19,21,0.14)] overflow-hidden bg-[#CBD2D8] group cursor-pointer"
              onClick={() => onOpenSpatialProject(currentHeroProject.id)}
            >
              <AnimatePresence initial={false}>
                <motion.img
                  key={currentHeroProject.id}
                  src={currentHeroProject.heroImage}
                  alt={currentHeroProject.title}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.75, ease: STUDIO_EASE }}
                  className="absolute inset-0 w-full h-full object-cover object-center grayscale contrast-[1.08] brightness-[0.96] group-hover:grayscale-[35%] transition-all duration-700"
                />
              </AnimatePresence>

              {/* 顶部高斯模糊大气透底带 */}
              <div className="absolute top-0 inset-x-0 px-5 py-3 bg-[#E5E9EC]/62 backdrop-blur-[12px] border-b border-[rgba(17,19,21,0.14)] flex items-center justify-between">
                <span className="mono-label text-[10px] text-[#111315]">
                  PLATE {String(heroSlideIdx + 1).padStart(2, '0')} / {String(spatialProjects.length).padStart(2, '0')}
                </span>
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setHeroSlideIdx(
                        (prev) => (prev - 1 + spatialProjects.length) % spatialProjects.length
                      )
                    }
                    className="px-2 py-0.5 border border-[rgba(17,19,21,0.22)] bg-[#FFFFFF]/80 hover:bg-[#32F2EC] font-mono text-[10px] text-[#111315] transition-colors cursor-pointer"
                    aria-label="上一张实景图"
                  >
                    PREV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setHeroSlideIdx((prev) => (prev + 1) % spatialProjects.length)
                    }
                    className="px-2 py-0.5 border border-[rgba(17,19,21,0.22)] bg-[#FFFFFF]/80 hover:bg-[#32F2EC] font-mono text-[10px] text-[#111315] transition-colors cursor-pointer"
                    aria-label="下一张实景图"
                  >
                    NEXT
                  </button>
                </div>
              </div>

              {/* 纯白锐角展签切片 */}
              <div className="absolute bottom-5 left-5 right-5 sm:right-auto sm:w-[290px] bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] p-4">
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[rgba(17,19,21,0.12)]">
                  <span className="mono-label text-[9.5px] text-[#4A5056]">
                    WORK NO. {String(heroSlideIdx + 1).padStart(2, '0')} / EXHIBITION SLIP
                  </span>
                  <span className="w-2 h-2 bg-[#32F2EC] shrink-0" />
                </div>
                <div className="font-serif-sc font-light text-[16px] text-[#111315] leading-snug truncate">
                  {currentHeroProject.title}
                </div>
                <div className="mt-1.5 flex items-center justify-between mono-label text-[9.5px] text-[#4A5056]">
                  <span className="truncate font-sans-sc text-[11px] normal-case tracking-[0.04em]">
                    {currentHeroProject.location} · {currentHeroProject.categoryName}
                  </span>
                  <span className="shrink-0 ml-2">{currentHeroProject.year}</span>
                </div>
              </div>

              {/* 底部荧光青轮播进度线 */}
              <div className="absolute bottom-0 inset-x-0 h-[2px] bg-[rgba(17,19,21,0.12)]">
                <motion.div
                  key={`hero-bar-${heroSlideIdx}-${heroPaused}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: heroPaused ? 0.3 : 1 }}
                  transition={{
                    duration: heroPaused ? 0.2 : HERO_SLIDE_MS / 1000,
                    ease: 'linear',
                  }}
                  className="h-full origin-left bg-[#32F2EC]"
                />
              </div>
            </div>

            {/* 右下角自我介绍小字（对角线错开主标题，限宽 360px） */}
            <div className="p-6 sm:p-8 lg:p-10 bg-[#EEF1F3] flex flex-col items-start lg:items-end justify-end">
              <div className="w-full max-w-[360px] space-y-3">
                <div className="mono-label text-[10px] text-[#4A5056] flex items-center justify-between border-b border-[rgba(17,19,21,0.14)] pb-2">
                  <span>CURATORIAL NOTE</span>
                  <span>00 / BIO</span>
                </div>
                <p className="monograph-prose text-[#111315]/78">
                  <CjkText text="你好，我是李晨澍。央美与 UCL 建筑背景，五年空间设计总监、合伙人，经手数千平方米商业展陈项目，也自主搭建面向日常需求的小型应用。空间与代码只是两种媒介，我的创作内核始终一致：追随人的真实行为，消解使用里的别扭与隔阂，交付自然、妥帖、可共情的体验。" />
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Screen 1 底部状态栏 */}
        <div className="h-[46px] px-5 sm:px-8 lg:px-12 border-t border-[rgba(17,19,21,0.14)] bg-[#E5E9EC] flex items-center justify-between gap-4">
          <span className="mono-label text-[10px] text-[#4A5056] truncate">
            CAFA / UCL BARTLETT · DESIGN DIRECTOR &amp; PARTNER
          </span>
          <button
            type="button"
            onClick={scrollToDimensions}
            className="mono-label text-[10.5px] text-[#111315] hover:bg-[#32F2EC] px-2.5 py-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            SCROLL ↓
          </button>
        </div>
      </section>

      {/* =================================================================
          SCREEN 2 · 四个角色维度（全屏交互切换画布，逢逗号强制断行 + 顺序打字动效）
          ================================================================= */}
      <section
        id="index-dimensions"
        onMouseEnter={() => setDimPaused(true)}
        onMouseLeave={() => setDimPaused(false)}
        className="min-h-[calc(100vh-56px)] flex flex-col justify-between bg-[#DCE2E6] border-b border-[rgba(17,19,21,0.14)]"
      >
        <div className="px-6 sm:px-10 lg:px-12 py-4 border-b border-[rgba(17,19,21,0.14)] flex items-center justify-between bg-[#E5E9EC]/70">
          <span className="mono-label text-[#4A5056]">
            SECTION 02 // FOUR DIMENSIONS OF PRACTICE
          </span>
          <span className="mono-label text-[#111315]">
            {activeDim.index} / 04
          </span>
        </div>

        {/* 主体容器：移动端选项卡置顶（order-1）紧贴内容上方，桌面端选项卡沉底（lg:order-2） */}
        <div className="flex-1 flex flex-col">
          {/* 4 个 1px 细线对齐的切换标签（带自动轮播进度细线） */}
          <div
            role="tablist"
            aria-label="四个角色维度切换"
            className="order-1 lg:order-2 grid grid-cols-2 lg:grid-cols-4 border-b lg:border-b-0 lg:border-t border-[rgba(17,19,21,0.14)] bg-[#E5E9EC]"
          >
            {roleDimensions.map((dim, idx) => {
              const isSelected = idx === activeDimIdx;
              return (
                <button
                  key={dim.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveDimIdx(idx)}
                  className={`relative text-left px-4 sm:px-7 py-4 sm:py-6 border-[rgba(17,19,21,0.14)] ${
                    idx % 2 === 0 ? 'border-r' : 'lg:border-r'
                  } ${idx < 2 ? 'border-b lg:border-b-0' : ''} last:border-r-0 transition-colors duration-200 cursor-pointer focus-visible:outline-none ${
                    isSelected
                      ? 'bg-[#32F2EC] text-[#111315]'
                      : 'bg-[#E5E9EC] text-[#111315]/72 hover:bg-[#EEF1F3] hover:text-[#111315]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-serif-sc font-light text-[14px] sm:text-[16px] tracking-[0.04em] whitespace-nowrap">
                      <span className="font-mono text-[10.5px] sm:text-[11px] mr-1.5 sm:mr-2 opacity-75">
                        {dim.index}
                      </span>
                      {dim.tabCn}
                    </span>
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 bg-[#111315] shrink-0"
                      />
                    )}
                  </div>
                  <div
                    className={`mt-1 sm:mt-1.5 mono-label text-[9.5px] sm:text-[10px] ${
                      isSelected ? 'text-[#111315]/85' : 'text-[#4A5056]'
                    }`}
                  >
                    {dim.tabEn}
                  </div>

                  {/* 当前激活项底部的自动轮播进度细线（直观提示可交互且自动切换） */}
                  {isSelected && (
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-[2px] bg-[#111315]/15 overflow-hidden"
                    >
                      <motion.div
                        key={`dim-bar-${activeDimIdx}-${dimPaused}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: dimPaused ? 0.35 : 1 }}
                        transition={{
                          duration: dimPaused ? 0.25 : DIM_AUTOPLAY_MS / 1000,
                          ease: 'linear',
                        }}
                        className="h-full origin-left bg-[#111315]"
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* 中央完整交互画布 */}
          <div className="order-2 lg:order-1 flex-1 grid grid-cols-1 lg:grid-cols-12">
            {/* 左侧：眉标 + 逢逗号断行的顺序打字大标语 + 展墙说明小字 */}
            <div className="lg:col-span-7 min-w-0 overflow-hidden p-6 sm:p-10 lg:p-14 xl:p-16 flex flex-col justify-between lg:border-r border-[rgba(17,19,21,0.14)]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDim.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.34, ease: STUDIO_EASE }}
                  className="my-auto py-6 sm:py-12 space-y-8 sm:space-y-10"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 bg-[#32F2EC] border border-[#111315]/25 inline-block shrink-0" />
                    <span className="mono-label text-[#111315]">
                      {activeDim.kicker}
                    </span>
                  </div>

                  {/* 严格遇逗号两行排版 + 顺序打字显现 */}
                  <h2 className="font-serif-sc font-extralight text-[34px] sm:text-[48px] lg:text-[56px] xl:text-[64px] leading-[1.24] tracking-[0.04em] text-[#111315]">
                    <EditorialTypewriter
                      key={activeDim.id}
                      lines={activeDim.headlineLines}
                      charDelayMs={115}
                      holdMs={3600}
                      loop={false}
                    />
                  </h2>

                  <div className="pt-6 border-t border-[rgba(17,19,21,0.14)] max-w-[460px]">
                    <p className="monograph-prose text-[#111315]/78">
                      <CjkText text={activeDim.prose} />
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="pt-6 flex items-center justify-between mono-label text-[10px] text-[#4A5056]">
                <span>AUTO-CYCLING · CLICK ANY TAB TO SWITCH</span>
                <span>MODE // INTERACTIVE PLATE</span>
              </div>
            </div>

            {/* 右侧：对应维度的氛围摄影切片 + 高斯模糊透底 + 纯白展签切片 */}
            <div className="lg:col-span-5 relative min-h-[360px] lg:min-h-full p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-[#E5E9EC]/65">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`visual-${activeDim.id}`}
                  initial={{ opacity: 0, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                  transition={{ duration: 0.42, ease: STUDIO_EASE }}
                  className="relative w-full"
                >
                  <div
                    onClick={() =>
                      activeDim.actionType === 'spatial'
                        ? onOpenSpatialProject(activeDim.targetId)
                        : onOpenAiArtifact(activeDim.targetId)
                    }
                    className="group relative aspect-[4/5] w-full max-h-[540px] overflow-hidden border border-[rgba(17,19,21,0.18)] bg-[#CBD2D8] cursor-pointer"
                  >
                    <img
                      src={activeDim.imageUrl}
                      alt={activeDim.slipTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover grayscale contrast-[1.08] group-hover:grayscale-0 group-hover:scale-[1.03] transition-all duration-700"
                    />

                    <div
                      aria-hidden="true"
                      className="absolute top-0 right-0 bottom-0 w-[6px] bg-[#32F2EC]/85 mix-blend-multiply"
                    />

                    <div className="absolute top-4 left-4 px-3 py-1.5 bg-[#E5E9EC]/65 backdrop-blur-[12px] border border-[rgba(17,19,21,0.16)] mono-label text-[9.5px] text-[#111315]">
                      {activeDim.slipCode}
                    </div>

                    <div className="absolute bottom-4 left-4 right-6 bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] p-4 flex flex-col gap-2">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-serif-sc font-light text-[15px] text-[#111315] truncate">
                          {activeDim.slipTitle}
                        </span>
                        <span className="mono-label text-[9.5px] text-[#4A5056] shrink-0">
                          {activeDim.index}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-[rgba(17,19,21,0.12)] flex items-center justify-between gap-3">
                        <span className="font-sans-sc text-[11px] text-[#4A5056] truncate">
                          {activeDim.slipMeta}
                        </span>
                        <span className="mono-label text-[9.5px] text-[#111315] group-hover:bg-[#32F2EC] px-1.5 py-0.5 transition-colors shrink-0">
                          {activeDim.actionLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          SCREEN 3 · 背书（首次滑入数字滚动 + 全量甲方名录 & 25 枚印记 Logo）与收口
          ================================================================= */}
      <section className="bg-[#E5E9EC]">
        {/* 1. 核心数字条：首次滑入视口自动滚动递增后永久锁定 */}
        <Reveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[rgba(17,19,21,0.14)]">
            {CORE_METRICS.map((m, idx) => (
              <div
                key={m.en}
                className={`px-6 sm:px-9 lg:px-12 py-10 sm:py-14 border-b lg:border-b-0 border-[rgba(17,19,21,0.14)] ${
                  idx % 2 === 0 ? 'border-r' : 'lg:border-r'
                } last:border-r-0 flex flex-col justify-between gap-5 bg-[#E5E9EC] hover:bg-[#EEF1F3] transition-colors`}
              >
                <div className="font-mono text-[38px] sm:text-[50px] lg:text-[56px] font-normal leading-none tracking-[-0.03em] text-[#111315]">
                  <CountUpValue value={m.value} />
                </div>
                <div className="space-y-1 pt-4 border-t border-[rgba(17,19,21,0.12)]">
                  <div className="mono-label text-[10px] text-[#4A5056]">
                    {m.en}
                  </div>
                  <div className="font-sans-sc text-[12.5px] text-[#111315]/78">
                    {m.zh}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Reveal>

        {/* 2. 全量合作甲方名录 + 25 枚黑墨纸感品牌 Logo 轮廓带 */}
        <Reveal>
          <div className="border-b border-[rgba(17,19,21,0.14)] bg-[#DCE2E6]/55">
            {/* 上层：全部 32 家合作甲方名录（饱满编排，不显稀疏） */}
            <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-[rgba(17,19,21,0.14)]">
              <div className="lg:col-span-3 px-6 sm:px-9 lg:px-12 py-7 lg:py-9 lg:border-r border-b lg:border-b-0 border-[rgba(17,19,21,0.14)] flex flex-col justify-between gap-2">
                <span className="mono-label text-[#111315]">SELECTED CLIENTS</span>
                <span className="mono-label text-[9.5px] text-[#4A5056]">
                  {ALL_CLIENTS_ROSTER.length} PARTNERS &amp; INSTITUTIONS
                </span>
              </div>
              <div className="lg:col-span-9 px-6 sm:px-9 lg:px-12 py-7 lg:py-9">
                <div className="flex flex-wrap items-center gap-y-2.5 text-[12.5px] sm:text-[13px] font-sans-sc font-light tracking-[0.05em] text-[#111315]/68">
                  {ALL_CLIENTS_ROSTER.map((client, i) => (
                    <span key={client} className="inline-flex items-center">
                      <span className="hover:text-[#111315] transition-colors">
                        {client}
                      </span>
                      {i < ALL_CLIENTS_ROSTER.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="mx-3 text-[rgba(17,19,21,0.22)]"
                        >
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* 下层：25 枚品牌 Logo 轮廓无缝单行印记带（mix-blend-multiply 印于冷银灰纸面，悬停清晰显墨） */}
            <div className="relative overflow-hidden py-5 bg-[#E5E9EC]/85 group/logos">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-14 sm:w-24 bg-gradient-to-r from-[#E5E9EC] to-transparent z-10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-14 sm:w-24 bg-gradient-to-l from-[#E5E9EC] to-transparent z-10"
              />
              <div className="marquee-track overflow-hidden">
                <div className="flex w-max items-center animate-monograph-marquee">
                  {[...CLIENT_LOGOS, ...CLIENT_LOGOS].map((logo, idx) => (
                    <div
                      key={`${logo.src}-${idx}`}
                      className="h-11 w-28 sm:w-32 px-4 border-r border-[rgba(17,19,21,0.1)] flex items-center justify-center shrink-0"
                    >
                      <img
                        src={assetUrl(logo.src)}
                        alt={logo.alt}
                        loading="eager"
                        decoding="async"
                        className="max-h-6 w-auto max-w-full object-contain mix-blend-multiply opacity-50 grayscale group-hover/logos:opacity-90 transition-opacity duration-400 select-none pointer-events-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* 3. 底部收口：严格杜绝中文孤字/孤标点（宽屏单行饱满呈现，窄屏语义均分两行） */}
        <Reveal className="bg-[#EEF1F3] px-6 sm:px-10 lg:px-14 py-24 sm:py-32">
          <div className="max-w-[1360px] flex flex-col xl:flex-row xl:items-end justify-between gap-12">
            <div className="space-y-6 min-w-0">
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 inline-block" />
                <span className="mono-label text-[#4A5056]">
                  LET&apos;S BUILD SOMETHING
                </span>
              </div>

              {/* 桌面端一行完整写完，绝不掉孤字/孤标点；极窄屏语义均衡分为「一起造点 / 有意思的东西。」 */}
              <h2 className="font-serif-sc font-extralight text-[34px] sm:text-[42px] lg:text-[52px] xl:text-[62px] leading-[1.2] tracking-[0.04em] text-[#111315]">
                <span className="hidden sm:inline whitespace-nowrap">
                  一起造点有意思的东西。
                </span>
                <span className="sm:hidden block">
                  <span className="block whitespace-nowrap">一起造点</span>
                  <span className="block whitespace-nowrap">有意思的东西。</span>
                </span>
              </h2>

              <p className="monograph-prose max-w-[600px] text-[#4A5056]">
                <CjkText
                  text="坐标上海。欢迎探讨新的工作机会、跨界合作，以及有意思的空间或数字项目。"
                  minTailChars={5}
                />
              </p>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center justify-center gap-4 px-8 py-4 bg-[#32F2EC] text-[#111315] border border-[#111315] hover:bg-[#111315] hover:text-[#32F2EC] font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>START A CONVERSATION</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
