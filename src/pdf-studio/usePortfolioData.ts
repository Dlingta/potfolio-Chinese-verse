import { useCallback, useEffect, useMemo, useState } from 'react';
import { PROJECTS } from '../data/portfolioData';
import { getLocalizedProject, SPATIAL_CATEGORY_ZH } from '../data/spatialChinese';
import { AI_ARTIFACTS, CONTACT_CONFIG } from '../data/aiLabData';
import { assetUrl } from '../utils/assetUrl';
import {
  BookPageDescriptor,
  IndexEntryItem,
  PdfChapterConfig,
  PdfEdition,
  PrintOnlyProfile,
  ProjectGalleryMode,
  ProjectPdfOverride,
  UnifiedPortfolioProject,
} from './types';
import { chunkGalleryByOrientation, useImageAspectRatios } from './imageAspect';

const STORAGE_KEY = 'li-chenshu-portfolio-pdf-studio-v1';

export interface SiteAboutSnapshot {
  authorNameZh: string;
  authorNameEn: string;
  headlineLines: [string, string];
  bioParagraphs: string[];
  portraitImage: string;
  methodologySlices: {
    index: string;
    en: string;
    title: string;
    body: string;
  }[];
  metrics: { value: string; en: string; zh: string }[];
  defaultContact: {
    city: string;
    email: string;
    wechatId: string;
    linkedinLabel: string;
    linkedinUrl: string;
  };
}

export const SITE_ABOUT_SNAPSHOT: SiteAboutSnapshot = {
  authorNameZh: '李晨澍',
  authorNameEn: 'LI CHENSHU',
  headlineLines: ['是天马行空的艺术家，', '也是务实的局中操盘手。'],
  bioParagraphs: [
    '我是李晨澍，常驻上海，拥有中央美术学院与伦敦大学学院巴特莱特建筑学院（UCL Bartlett）建筑教育背景。过去五年，我以设计总监与合伙人身份，带领跨专业团队完成了 20 余个商业地标装置、美术馆展陈与品牌快闪空间的从零到一落地。',
    '我始终相信，好的设计既需要建筑师对空间结构与美学的长期定力，更需要对商业现实、施工工艺与普通人真实情绪的体察。从 70 米高的户外镜面不锈钢滑梯，到 6 英寸手机屏幕里的轻量 AI 小工具，变的是媒介尺度，不变的是用克制而真诚的设计去解决真问题。',
  ],
  portraitImage: assetUrl(CONTACT_CONFIG.portraitImage),
  methodologySlices: [
    {
      index: '01',
      en: 'TRANSLATE ANXIETY',
      title: '转译焦虑，而非照单全收',
      body: '听懂甲方需求背后的真实困境，将其转译为清晰可执行的空间策略与动线逻辑。',
    },
    {
      index: '02',
      en: 'CONCRETE EMPATHY',
      title: '具象共情，拒绝抽象自嗨',
      body: '在意普通路人是否愿意停下脚步，用有温度的尺度、光影与互动卸下心理防备。',
    },
    {
      index: '03',
      en: 'RESPECT REALITY',
      title: '尊重现实的粗糙，守住落地底线',
      body: '在充满预算、消防与工期妥协的施工现场，守住核心空间体验不被稀释，高完成度交付。',
    },
  ],
  metrics: [
    { value: '20+', en: 'DELIVERED', zh: '全流程落地空间项目' },
    { value: '80%', en: 'WIN RATE', zh: '核心方案招投标中标率' },
    { value: '10–20', en: 'TEAM SIZE', zh: '统筹跨专业协作团队' },
    { value: '04', en: 'AI UTILITIES', zh: '独立研发实用数字造物' },
  ],
  defaultContact: {
    city: CONTACT_CONFIG.city,
    email: CONTACT_CONFIG.email,
    wechatId: CONTACT_CONFIG.wechatId,
    linkedinLabel: CONTACT_CONFIG.linkedinLabel,
    linkedinUrl: CONTACT_CONFIG.linkedinUrl,
  },
};

const CHAPTER_METADATA: Record<
  string,
  { titleZh: string; titleEn: string; description: string }
> = {
  commercial: {
    titleZh: SPATIAL_CATEGORY_ZH.commercial,
    titleEn: 'COMMERCIAL REVITALIZATION',
    description:
      '聚焦城市商业综合体、滨水广场与文旅公共节点，以高辨识度公共艺术装置与参与式光影场域激活昼夜客流与在地记忆。',
  },
  brand: {
    titleZh: SPATIAL_CATEGORY_ZH.brand,
    titleEn: 'BRAND · RETAIL · FASHION',
    description:
      '为奢侈品、消费品牌与先锋时装打造快闪空间与沉浸式体验场，以克制而体贴的细节消解消费防备。',
  },
  exhibition: {
    titleZh: SPATIAL_CATEGORY_ZH.exhibition,
    titleEn: 'EXHIBITION & MUSEUM',
    description:
      '游走于美术馆白盒子与品牌文化展馆之间，统筹空间叙事、多感官交互装置与严谨的展陈构造落地。',
  },
  event: {
    titleZh: SPATIAL_CATEGORY_ZH.event,
    titleEn: 'CIVIC & CULTURAL EVENTS',
    description:
      '以高完成度的舞台空间、模块化临时构筑与光影视觉系统，承载城市级节庆、论坛与文化现场。',
  },
  virtual: {
    titleZh: SPATIAL_CATEGORY_ZH.virtual,
    titleEn: 'CROSS-MEDIA & VIRTUAL',
    description:
      '在物理建筑之外延伸数字空间语言，探索程序化虚拟场景、线上演出容器与跨媒介叙事。',
  },
  'ai-workbench': {
    titleZh: 'AI 实验与实用造物',
    titleEn: 'AI UTILITY WORKBENCH',
    description:
      '把空间设计的系统思维与当下 AI 工具链结合，从 70 米城市地标走向 6 英寸屏幕，亲手构建低摩擦实用原型。',
  },
};

const DEFAULT_PRODUCTION_URL = 'https://potfolio-chinese-verse.vercel.app/';

function getDefaultPortfolioUrl(): string {
  if (typeof window === 'undefined') {
    return DEFAULT_PRODUCTION_URL;
  }
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app')) {
    return DEFAULT_PRODUCTION_URL;
  }
  return `${window.location.origin}${window.location.pathname}`;
}

/**
 * 实时汇总网站全部空间项目（27个）与 AI 实验台作品（4个），确保单一数据源同步
 */
export function buildUnifiedCatalog(): UnifiedPortfolioProject[] {
  const spatialList: UnifiedPortfolioProject[] = PROJECTS.map((raw) => {
    const p = getLocalizedProject(raw);
    const seen = new Set<string>();
    const gallery = p.gallery
      .filter((img) => {
        if (!img.url || seen.has(img.url)) return false;
        seen.add(img.url);
        return true;
      })
      .map((img) => ({
        url: img.url,
        caption: img.caption,
        category: img.category,
      }));

    return {
      id: p.id,
      sourceType: 'spatial',
      defaultChapterId: p.categoryKey,
      title: p.title,
      year: p.year,
      location: p.location,
      client: p.client,
      role: p.role,
      hook: p.hook,
      background: p.background,
      whatIDid: p.whatIDid,
      outcome: p.outcome,
      categoryName: p.categoryName,
      tags: p.tags,
      specs: p.specs,
      heroImage: p.heroImage,
      gallery,
      videoUrl: null,
      liveUrl: null,
    };
  });

  const aiList: UnifiedPortfolioProject[] = AI_ARTIFACTS.map((item) => ({
    id: `ai-${item.id}`,
    sourceType: 'ai-lab',
    defaultChapterId: 'ai-workbench',
    title: item.name,
    subtitle: item.subtitle,
    year: '2025–2026',
    location: '上海 · 数字造物',
    client: item.dossier.status,
    role: '独立产品定义 · 交互原型 · 全栈实现',
    hook: item.oneLiner,
    background: item.dossier.origin,
    whatIDid: item.dossier.highlights.join(' '),
    outcome: item.dossier.painPoint,
    categoryName: `AI 实验台 · ${item.categoryLabel}`,
    tags: item.dossier.stack.split('·').map((s) => s.trim()),
    specs: {
      scale: `${item.aspectLabel} · ${item.orientation === 'portrait' ? '移动端竖屏原型' : '桌面端横屏工具'}`,
      medium: item.dossier.stack,
      duration: item.dossier.status,
    },
    heroImage: item.media.coverImage,
    gallery: item.media.screenshots.map((s) => ({
      url: s.url,
      caption: s.caption,
      category: s.ratio,
    })),
    videoUrl: item.media.videoUrl,
    liveUrl: item.liveUrl,
    aspectLabel: item.aspectLabel,
    orientation: item.orientation,
  }));

  return [...spatialList, ...aiList];
}

function buildDefaultPrintOnlyProfile(): PrintOnlyProfile {
  return {
    tailoredForeword: '',
    includeCvPage: true,
    cvPlacement: 'after-about',
    privatePhone: '',
    privateEmail: CONTACT_CONFIG.email,
    privateWechat: CONTACT_CONFIG.wechatId,
    city: '上海 · 可配合全国及海外项目出差',
    availability: '开放空间设计总监 / 策展统筹 / 品牌体验与跨界创新机会',
    portfolioLiveUrl: getDefaultPortfolioUrl(),
    experiences: [
      {
        id: 'exp-1',
        period: '2021 — 至今',
        role: '设计总监 / 合伙人',
        org: '上海 · 空间策展与新媒体建筑实践',
        summary:
          '主导商业公共艺术地标、美术馆特展与品牌体验空间的策略提案、设计研发与全流程交付；保持 80% 招投标中标率，统筹 10–20 人跨专业设计与施工团队，落地 20+ 重点项目。',
      },
      {
        id: 'exp-2',
        period: '2019 — 2021',
        role: '空间主创设计师',
        org: '上海 / 伦敦 · 跨学科空间与交互装置',
        summary:
          '深耕参数化形态、动态光学材质与沉浸式展览空间设计，参与多项国际品牌快闪、时装周特展及城市级夜经济公共装置创作。',
      },
    ],
    educations: [
      {
        id: 'edu-1',
        period: '建筑学硕士 · M.Arch',
        schoolEn: 'UCL Bartlett',
        schoolZh: '伦敦大学学院巴特莱特建筑学院',
        degree: '伦敦 · 建筑学与实验空间研究',
        note: '系统接受先锋建筑叙事、参数化形态生成与跨媒介空间实验训练。',
      },
      {
        id: 'edu-2',
        period: '建筑学学士 · B.Arch',
        schoolEn: 'CAFA',
        schoolZh: '中央美术学院建筑学院',
        degree: '北京 · 建筑学',
        note: '扎实的美术学院造型素养、空间比例控制与建筑构造基础。',
      },
    ],
    coreSkills: [
      '空间策略与高胜率招投标提案',
      '10–20人跨专业团队与供应商统筹',
      '非标结构工艺、灯光与安全营运闭环',
      '美术馆级展陈与品牌快闪体验设计',
      'AI 辅助工作流与轻量交互原型开发',
      '中英双语汇报与跨国团队协作',
    ],
  };
}

function createChaptersForOrder(
  catalog: UnifiedPortfolioProject[],
  chapterOrder: string[]
): PdfChapterConfig[] {
  return chapterOrder.map((chId) => {
    const meta = CHAPTER_METADATA[chId] ?? {
      titleZh: chId,
      titleEn: chId.toUpperCase(),
      description: '',
    };
    const projectIds = catalog
      .filter((p) => p.defaultChapterId === chId)
      .map((p) => p.id);
    return {
      id: chId,
      titleZh: meta.titleZh,
      titleEn: meta.titleEn,
      description: meta.description,
      enabled: projectIds.length > 0,
      projectIds,
    };
  });
}

function createOverridesForSelection(
  catalog: UnifiedPortfolioProject[],
  selectedIds: Set<string>,
  bleedIds: Set<string> = new Set(),
  defaultGalleryMode: ProjectGalleryMode = 'one-page'
): Record<string, ProjectPdfOverride> {
  const map: Record<string, ProjectPdfOverride> = {};
  for (const p of catalog) {
    map[p.id] = {
      enabled: selectedIds.has(p.id),
      layout: bleedIds.has(p.id) ? 'hero-bleed' : 'standard',
      hiddenImageUrls: [],
      galleryMode: defaultGalleryMode,
    };
  }
  return map;
}

function buildInitialEditions(catalog: UnifiedPortfolioProject[]): PdfEdition[] {
  const firstHero = catalog[0]?.heroImage ?? '';
  const defaultPrintOnly = buildDefaultPrintOnlyProfile();
  const todayMark = 'EDITION 2026 // SHANGHAI';

  // 版本 1：空间总监 · 商业落地版（核心商业/品牌/展陈代表作 + 2个工作流AI工具）
  const directorIds = new Set([
    'yibin-slide',
    'tiandi-of-lanterns',
    'wuhan-surge-party',
    'night-fire-bfc',
    'light-never-goes-out-2',
    'osuga-pop-up',
    'lancome-popup',
    'moutai-hall',
    'the-new-observer',
    'xintiandi-art-odyssey',
    'ai-schedule-tool-v2',
    'ai-scale-ar-calibrator',
  ]);

  const edition1: PdfEdition = {
    id: 'edition-spatial-director',
    name: '空间总监 · 商业落地版',
    updatedAt: Date.now(),
    format: '16:9',
    includeCover: true,
    includeAbout: true,
    includeIndex: true,
    includeChapterDividers: true,
    includeColophon: true,
    cover: {
      layout: 'editorial',
      dedication: 'Selected Works for Spatial Direction & Commercial Experience',
      headline: '在场，且实用。',
      subtitle: '空间策展 · 商业地标落地 · 跨媒介体验作品专刊',
      editionMark: todayMark,
      coverImageUrl:
        catalog.find((p) => p.id === 'yibin-slide')?.heroImage ?? firstHero,
    },
    chapters: createChaptersForOrder(catalog, [
      'commercial',
      'brand',
      'exhibition',
      'event',
      'virtual',
      'ai-workbench',
    ]),
    projectOverrides: createOverridesForSelection(
      catalog,
      directorIds,
      new Set(['yibin-slide', 'tiandi-of-lanterns'])
    ),
    printOnly: { ...defaultPrintOnly },
  };

  // 版本 2：AI 实验与跨界体验版（AI 实用造物置顶 + 交互/虚拟/新媒体代表作）
  const aiCrossoverIds = new Set([
    'ai-schedule-tool-v2',
    'ai-scale-ar-calibrator',
    'ai-petal-breath',
    'ai-baby-planet-diary',
    'tiandi-of-lanterns',
    'the-new-observer',
    'yibin-slide',
    'nobodys-party',
    'osuga-pop-up',
  ]);

  const edition2: PdfEdition = {
    id: 'edition-ai-crossover',
    name: 'AI 实验与跨界版',
    updatedAt: Date.now() - 1000,
    format: '16:9',
    includeCover: true,
    includeAbout: true,
    includeIndex: true,
    includeChapterDividers: true,
    includeColophon: true,
    cover: {
      layout: 'bleed',
      dedication: 'Selected Works for Creative Technology & Spatial Experience',
      headline: '在场，且实用。',
      subtitle: '从 70 米城市公共地标，到 6 英寸实用 AI 造物',
      editionMark: todayMark,
      coverImageUrl:
        catalog.find((p) => p.id === 'tiandi-of-lanterns')?.heroImage ?? firstHero,
    },
    chapters: createChaptersForOrder(catalog, [
      'ai-workbench',
      'commercial',
      'exhibition',
      'brand',
      'virtual',
      'event',
    ]),
    projectOverrides: createOverridesForSelection(
      catalog,
      aiCrossoverIds,
      new Set(['tiandi-of-lanterns'])
    ),
    printOnly: {
      ...defaultPrintOnly,
      tailoredForeword:
        '本版本重点收录我在物理空间交互装置与 AI 实用数字造物之间的跨界实践——既具备从概念到施工落地的统筹能力，也习惯用前沿工具快速构建面向真实日常的最小可行原型。',
    },
  };

  // 版本 3：15页 HR 初筛精简版（快节奏高密度，关闭章节扉页，直击核心代表作）
  const hrBriefIds = new Set([
    'yibin-slide',
    'tiandi-of-lanterns',
    'osuga-pop-up',
    'moutai-hall',
    'the-new-observer',
    'ai-schedule-tool-v2',
    'ai-baby-planet-diary',
  ]);

  const edition3: PdfEdition = {
    id: 'edition-hr-brief',
    name: '15页 HR 初筛精简版',
    updatedAt: Date.now() - 2000,
    format: '16:9',
    includeCover: true,
    includeAbout: true,
    includeIndex: true,
    includeChapterDividers: false,
    includeColophon: true,
    cover: {
      layout: 'editorial',
      dedication: 'Selected Works · Executive Summary Edition',
      headline: '在场，且实用。',
      subtitle: '精选代表作与一页式履历（3 分钟速览版）',
      editionMark: todayMark,
      coverImageUrl:
        catalog.find((p) => p.id === 'yibin-slide')?.heroImage ?? firstHero,
    },
    chapters: createChaptersForOrder(catalog, [
      'commercial',
      'brand',
      'exhibition',
      'ai-workbench',
      'event',
      'virtual',
    ]),
    projectOverrides: createOverridesForSelection(
      catalog,
      hrBriefIds,
      new Set(),
      'none'
    ),
    printOnly: {
      ...defaultPrintOnly,
      includeCvPage: true,
      cvPlacement: 'after-about',
    },
  };

  return [edition1, edition2, edition3];
}

/**
 * 将已保存的 localStorage 版本与最新网站作品目录做无损同步：
 * 如果创作者日后在网站里新增了作品，新作品会自动出现在对应章节的大纲里。
 */
function syncEditionWithCatalog(
  edition: PdfEdition,
  catalog: UnifiedPortfolioProject[]
): PdfEdition {
  const validIds = new Set(catalog.map((p) => p.id));
  const placedIds = new Set<string>();

  const chapters = edition.chapters.map((ch) => {
    const filtered = ch.projectIds.filter((id) => {
      if (!validIds.has(id) || placedIds.has(id)) return false;
      placedIds.add(id);
      return true;
    });
    return { ...ch, projectIds: filtered };
  });

  // 将新增的网站作品自动追加到其默认章节
  for (const proj of catalog) {
    if (!placedIds.has(proj.id)) {
      let target = chapters.find((c) => c.id === proj.defaultChapterId);
      if (!target) {
        const meta = CHAPTER_METADATA[proj.defaultChapterId] ?? {
          titleZh: proj.categoryName,
          titleEn: proj.defaultChapterId.toUpperCase(),
          description: '',
        };
        target = {
          id: proj.defaultChapterId,
          titleZh: meta.titleZh,
          titleEn: meta.titleEn,
          description: meta.description,
          enabled: true,
          projectIds: [],
        };
        chapters.push(target);
      }
      target.projectIds.push(proj.id);
      placedIds.add(proj.id);
    }
  }

  const defaultGalleryForEdition: ProjectGalleryMode =
    edition.id === 'edition-hr-brief' ? 'none' : 'one-page';
  const overrides: Record<string, ProjectPdfOverride> = {};
  for (const proj of catalog) {
    const existing = edition.projectOverrides[proj.id];
    if (!existing) {
      overrides[proj.id] = {
        enabled: false,
        layout: 'standard',
        hiddenImageUrls: [],
        galleryMode: defaultGalleryForEdition,
      };
    } else {
      const migratedMode: ProjectGalleryMode =
        existing.galleryMode ??
        (existing.includeExtendedGallery ? 'all-pages' : defaultGalleryForEdition);
      overrides[proj.id] = {
        ...existing,
        galleryMode: migratedMode,
      };
    }
  }

  const savedUrl = edition.printOnly?.portfolioLiveUrl?.trim() ?? '';
  const isStaleDefaultUrl =
    !savedUrl ||
    savedUrl.includes('github.io') ||
    savedUrl.includes('localhost') ||
    savedUrl.includes('.run.app');

  return {
    ...edition,
    chapters,
    projectOverrides: overrides,
    printOnly: {
      ...edition.printOnly,
      portfolioLiveUrl: isStaleDefaultUrl ? getDefaultPortfolioUrl() : savedUrl,
    },
  };
}

/**
 * 实时计算全书精确分页树与目录页码映射（保证目录页码与每页角标 100% 同步）
 */
export function computeBookPlan(
  edition: PdfEdition,
  catalogMap: Map<string, UnifiedPortfolioProject>,
  aspectRatios: Record<string, number> = {}
): { pages: BookPageDescriptor[]; indexGroups: IndexEntryItem[] } {
  // 1. 收集启用的章节与项目
  const activeChapters: {
    chapter: PdfChapterConfig;
    chapterNumber: string;
    projects: UnifiedPortfolioProject[];
  }[] = [];

  let activeChCounter = 0;
  for (const ch of edition.chapters) {
    if (!ch.enabled) continue;
    const enabledProjects = ch.projectIds
      .map((id) => catalogMap.get(id))
      .filter((p): p is UnifiedPortfolioProject => {
        if (!p) return false;
        const ov = edition.projectOverrides[p.id];
        return ov ? ov.enabled : false;
      });
    if (enabledProjects.length === 0) continue;
    activeChCounter++;
    activeChapters.push({
      chapter: ch,
      chapterNumber: String(activeChCounter).padStart(2, '0'),
      projects: enabledProjects,
    });
  }

  // 2. 多栏瑞士目录页（16:9 最多 3 栏 / A4 2 栏），单页轻松排下 36+ 作品，避免零碎跨页
  const maxIndexRowsPerPage = 42;
  const totalFlatIndexRows = activeChapters.reduce(
    (sum, item) => sum + 1 + item.projects.length,
    0
  );
  const indexPageCount = edition.includeIndex
    ? Math.max(1, Math.ceil(totalFlatIndexRows / maxIndexRowsPerPage))
    : 0;

  // 3. 顺序拼装页面树并精确递增页码
  const pages: BookPageDescriptor[] = [];
  let pageNum = 1;

  if (edition.includeCover) {
    pages.push({
      key: 'cover',
      kind: 'cover',
      pageNumber: pageNum++,
      label: '封面 Cover',
    });
  }

  if (edition.includeAbout) {
    pages.push({
      key: 'about',
      kind: 'about',
      pageNumber: pageNum++,
      label: '关于与理念 About',
    });
  }

  if (
    edition.printOnly.includeCvPage &&
    edition.printOnly.cvPlacement === 'after-about'
  ) {
    pages.push({
      key: 'cv',
      kind: 'cv',
      pageNumber: pageNum++,
      label: '一页式简历 Print CV',
    });
  }

  if (edition.includeIndex) {
    for (let i = 0; i < indexPageCount; i++) {
      pages.push({
        key: `index-${i}`,
        kind: 'index',
        pageNumber: pageNum++,
        label: indexPageCount > 1 ? `总目录 Index (${i + 1}/${indexPageCount})` : '总目录 Index',
        indexSliceStart: i * maxIndexRowsPerPage,
        indexSliceEnd: (i + 1) * maxIndexRowsPerPage,
      });
    }
  }

  const indexGroups: IndexEntryItem[] = [];

  for (let idx = 0; idx < activeChapters.length; idx++) {
    const { chapter, chapterNumber, projects } = activeChapters[idx];
    let chapterPageNumber: number | undefined;

    if (edition.includeChapterDividers) {
      chapterPageNumber = pageNum;
      pages.push({
        key: `chapter-${chapter.id}`,
        kind: 'chapter',
        pageNumber: pageNum++,
        label: `扉页 ${chapterNumber} · ${chapter.titleZh}`,
        chapterId: chapter.id,
        chapterIndex: idx + 1,
      });
    }

    const indexProjects: IndexEntryItem['projects'] = [];

    for (const proj of projects) {
      const ov = edition.projectOverrides[proj.id];
      const projectStartPage = pageNum;
      const displayTitle = ov?.customTitle?.trim() || proj.title;
      const displayLocation = ov?.customLocation?.trim() || proj.location;
      const displayYear = ov?.customYear?.trim() || proj.year;
      const displayRole = ov?.customRole?.trim() || proj.role;

      pages.push({
        key: `project-${proj.id}`,
        kind: 'project',
        pageNumber: pageNum++,
        label: displayTitle,
        chapterId: chapter.id,
        chapterIndex: idx + 1,
        projectId: proj.id,
      });

      // 主图+文字单页后，自动根据剩余配图横竖比例另起独立配图页
      const galleryMode: ProjectGalleryMode =
        ov?.galleryMode ?? (ov?.includeExtendedGallery ? 'all-pages' : 'one-page');
      const heroSrc =
        ov?.customStillImage?.trim() ||
        ov?.customHeroImage?.trim() ||
        proj.heroImage;
      const hiddenSet = new Set(ov?.hiddenImageUrls ?? []);
      const remainingGallery = proj.gallery.filter(
        (img) => img.url && img.url !== heroSrc && !hiddenSet.has(img.url)
      );

      if (
        ov?.layout !== 'gallery-grid' &&
        galleryMode !== 'none' &&
        remainingGallery.length > 0
      ) {
        const chunks = chunkGalleryByOrientation(
          remainingGallery,
          aspectRatios,
          edition.format,
          galleryMode
        );
        chunks.forEach((chunk, chunkIdx) => {
          pages.push({
            key: `project-gallery-${proj.id}-${chunkIdx}`,
            kind: 'project-gallery',
            pageNumber: pageNum++,
            label:
              chunks.length > 1
                ? `${displayTitle} · 配图 (${chunkIdx + 1}/${chunks.length})`
                : `${displayTitle} · 实景配图`,
            chapterId: chapter.id,
            chapterIndex: idx + 1,
            projectId: proj.id,
            galleryUrls: chunk.map((img) => img.url),
            galleryPageIndex: chunkIdx + 1,
            galleryPageTotal: chunks.length,
          });
        });
      }

      indexProjects.push({
        id: proj.id,
        title: displayTitle,
        location: displayLocation,
        year: displayYear,
        role: displayRole,
        pageNumber: projectStartPage,
        sourceType: proj.sourceType,
      });
    }

    indexGroups.push({
      chapterId: chapter.id,
      chapterNumber,
      chapterTitleZh: chapter.titleZh,
      chapterTitleEn: chapter.titleEn,
      chapterPageNumber,
      projects: indexProjects,
    });
  }

  if (
    edition.printOnly.includeCvPage &&
    edition.printOnly.cvPlacement === 'before-colophon'
  ) {
    pages.push({
      key: 'cv',
      kind: 'cv',
      pageNumber: pageNum++,
      label: '一页式简历 Print CV',
    });
  }

  if (edition.includeColophon) {
    pages.push({
      key: 'colophon',
      kind: 'colophon',
      pageNumber: pageNum++,
      label: '封底联络 Colophon',
    });
  }

  return { pages, indexGroups };
}

interface StoredStudioState {
  activeEditionId: string;
  editions: PdfEdition[];
}

export function usePortfolioData() {
  const catalog = useMemo(() => buildUnifiedCatalog(), []);
  const catalogMap = useMemo(
    () => new Map(catalog.map((item) => [item.id, item])),
    [catalog]
  );

  const [state, setState] = useState<StoredStudioState>(() => {
    const defaults = buildInitialEditions(catalog);
    if (typeof window === 'undefined') {
      return { activeEditionId: defaults[0].id, editions: defaults };
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { activeEditionId: defaults[0].id, editions: defaults };
      }
      const parsed = JSON.parse(raw) as StoredStudioState;
      if (!parsed?.editions?.length) {
        return { activeEditionId: defaults[0].id, editions: defaults };
      }
      const synced = parsed.editions.map((ed) => syncEditionWithCatalog(ed, catalog));
      const activeId = synced.some((e) => e.id === parsed.activeEditionId)
        ? parsed.activeEditionId
        : synced[0].id;
      return { activeEditionId: activeId, editions: synced };
    } catch {
      return { activeEditionId: defaults[0].id, editions: defaults };
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  const activeEdition = useMemo(
    () =>
      state.editions.find((e) => e.id === state.activeEditionId) ??
      state.editions[0],
    [state]
  );

  // 探测当前版本启用作品的全部图片真实宽高比，驱动横竖自适应排版
  const activeImageUrls = useMemo(() => {
    const urls: string[] = [];
    for (const ch of activeEdition.chapters) {
      if (!ch.enabled) continue;
      for (const projId of ch.projectIds) {
        const ov = activeEdition.projectOverrides[projId];
        if (!ov?.enabled) continue;
        const proj = catalogMap.get(projId);
        if (!proj) continue;
        const hero = ov.customStillImage || ov.customHeroImage || proj.heroImage;
        if (hero) urls.push(hero);
        const hidden = new Set(ov.hiddenImageUrls ?? []);
        for (const g of proj.gallery) {
          if (g.url && !hidden.has(g.url)) urls.push(g.url);
        }
      }
    }
    return urls;
  }, [activeEdition, catalogMap]);

  const aspectRatios = useImageAspectRatios(activeImageUrls);

  const bookPlan = useMemo(
    () => computeBookPlan(activeEdition, catalogMap, aspectRatios),
    [activeEdition, catalogMap, aspectRatios]
  );

  const updateActiveEdition = useCallback(
    (updater: (prev: PdfEdition) => PdfEdition) => {
      setState((prev) => ({
        ...prev,
        editions: prev.editions.map((ed) =>
          ed.id === prev.activeEditionId
            ? { ...updater(ed), updatedAt: Date.now() }
            : ed
        ),
      }));
    },
    []
  );

  const setActiveEditionId = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeEditionId: id }));
  }, []);

  const createEdition = useCallback(
    (name: string) => {
      const defaults = buildInitialEditions(catalog);
      const base = defaults[0];
      const next: PdfEdition = {
        ...base,
        id: `edition-${Date.now()}`,
        name: name.trim() || `自定义投递版 ${state.editions.length + 1}`,
        updatedAt: Date.now(),
      };
      setState((prev) => ({
        activeEditionId: next.id,
        editions: [...prev.editions, next],
      }));
    },
    [catalog, state.editions.length]
  );

  const duplicateActiveEdition = useCallback(() => {
    setState((prev) => {
      const current =
        prev.editions.find((e) => e.id === prev.activeEditionId) ?? prev.editions[0];
      const copy: PdfEdition = JSON.parse(JSON.stringify(current));
      copy.id = `edition-${Date.now()}`;
      copy.name = `${current.name} (副本)`;
      copy.updatedAt = Date.now();
      return {
        activeEditionId: copy.id,
        editions: [...prev.editions, copy],
      };
    });
  }, []);

  const renameActiveEdition = useCallback((newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      editions: prev.editions.map((e) =>
        e.id === prev.activeEditionId ? { ...e, name: trimmed, updatedAt: Date.now() } : e
      ),
    }));
  }, []);

  const deleteActiveEdition = useCallback(() => {
    setState((prev) => {
      if (prev.editions.length <= 1) return prev;
      const remaining = prev.editions.filter((e) => e.id !== prev.activeEditionId);
      return {
        activeEditionId: remaining[0].id,
        editions: remaining,
      };
    });
  }, []);

  const resetAllPresets = useCallback(() => {
    const defaults = buildInitialEditions(catalog);
    setState({ activeEditionId: defaults[0].id, editions: defaults });
  }, [catalog]);

  return {
    catalog,
    catalogMap,
    aspectRatios,
    editions: state.editions,
    activeEdition,
    bookPlan,
    setActiveEditionId,
    updateActiveEdition,
    createEdition,
    duplicateActiveEdition,
    renameActiveEdition,
    deleteActiveEdition,
    resetAllPresets,
  };
}
