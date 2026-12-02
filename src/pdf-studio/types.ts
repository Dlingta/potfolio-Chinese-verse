export type PdfPageFormat = '16:9' | 'a4';

export type CoverLayoutStyle = 'bleed' | 'editorial';

export type ProjectSpreadLayout = 'standard' | 'hero-bleed' | 'gallery-grid';

export type CvPlacement = 'after-about' | 'before-colophon';

export type ProjectSourceType = 'spatial' | 'ai-lab';

export interface UnifiedProjectImage {
  url: string;
  caption: string;
  category?: string;
}

/**
 * 统一的项目数据结构（实时从原站 portfolioData + spatialChinese + aiLabData 适配，单一数据源）
 */
export interface UnifiedPortfolioProject {
  id: string;
  sourceType: ProjectSourceType;
  defaultChapterId: string;
  title: string;
  subtitle?: string;
  year: string;
  location: string;
  client: string;
  role: string;
  hook: string;
  background: string;
  whatIDid: string;
  outcome: string;
  categoryName: string;
  tags: string[];
  specs: {
    scale: string;
    medium: string;
    duration: string;
  };
  heroImage: string;
  gallery: UnifiedProjectImage[];
  /** 仅交互/视频项目使用 */
  videoUrl?: string | null;
  liveUrl?: string | null;
  aspectLabel?: string;
  orientation?: 'landscape' | 'portrait';
}

export interface PdfChapterConfig {
  id: string;
  titleZh: string;
  titleEn: string;
  description: string;
  enabled: boolean;
  /** 按顺序排列的项目 ID */
  projectIds: string[];
}

export type ProjectGalleryMode = 'none' | 'one-page' | 'all-pages';

export interface ProjectPdfOverride {
  enabled: boolean;
  layout: ProjectSpreadLayout;
  customTitle?: string;
  customHook?: string;
  customRole?: string;
  customYear?: string;
  customLocation?: string;
  customScale?: string;
  customSummary?: string;
  /** 指定用于 PDF 的主视觉图 URL */
  customHeroImage?: string;
  /** 针对视频/交互项目的自定义定格图（Data URL 或路径） */
  customStillImage?: string;
  /** 勾选隐藏的次要配图 URL 列表 */
  hiddenImageUrls: string[];
  /** 配图页策略：none=仅主图单页 / one-page=另起1页智能排布剩余配图 / all-pages=全部剩余配图自动分页 */
  galleryMode?: ProjectGalleryMode;
  /** 兼容旧版字段 */
  includeExtendedGallery?: boolean;
}

export interface PrintCvExperience {
  id: string;
  period: string;
  role: string;
  org: string;
  summary: string;
}

export interface PrintCvEducation {
  id: string;
  period: string;
  schoolEn: string;
  schoolZh: string;
  degree: string;
  note: string;
}

export interface PrintOnlyProfile {
  /** 针对该岗位的简短投递附言（融入开篇 About 区域） */
  tailoredForeword: string;
  /** 是否插入一页式正式简历 */
  includeCvPage: boolean;
  cvPlacement: CvPlacement;
  /** 纸面私密联系方式（仅存 localStorage，不写入网站公开代码） */
  privatePhone: string;
  privateEmail: string;
  privateWechat: string;
  city: string;
  availability: string;
  /** 封底二维码与可点击原站链接（默认取当前网站地址） */
  portfolioLiveUrl: string;
  experiences: PrintCvExperience[];
  educations: PrintCvEducation[];
  coreSkills: string[];
}

export interface CoverCustomization {
  layout: CoverLayoutStyle;
  /** 定向致意，例如 Selected Works for [目标公司 / 岗位名] */
  dedication: string;
  /** 主标题（默认继承原站「在场，且实用。」） */
  headline: string;
  /** 副标题 */
  subtitle: string;
  /** 版本号 / 日期印记 */
  editionMark: string;
  /** 封面主图 URL（支持从任意项目主图选择或本地上传） */
  coverImageUrl: string;
}

export interface PdfEdition {
  id: string;
  name: string;
  updatedAt: number;
  format: PdfPageFormat;
  includeCover: boolean;
  includeAbout: boolean;
  includeIndex: boolean;
  includeChapterDividers: boolean;
  includeColophon: boolean;
  cover: CoverCustomization;
  chapters: PdfChapterConfig[];
  projectOverrides: Record<string, ProjectPdfOverride>;
  printOnly: PrintOnlyProfile;
}

export type BookPageKind =
  | 'cover'
  | 'about'
  | 'cv'
  | 'index'
  | 'chapter'
  | 'project'
  | 'project-gallery'
  | 'colophon';

export interface BookPageDescriptor {
  key: string;
  kind: BookPageKind;
  pageNumber: number;
  label: string;
  chapterId?: string;
  chapterIndex?: number;
  projectId?: string;
  /** 目录分页切片索引 */
  indexSliceStart?: number;
  indexSliceEnd?: number;
  /** 扩展图集精确分片 URL 列表 */
  galleryUrls?: string[];
  galleryPageIndex?: number;
  galleryPageTotal?: number;
}

export interface IndexEntryItem {
  chapterId: string;
  chapterNumber: string;
  chapterTitleZh: string;
  chapterTitleEn: string;
  chapterPageNumber?: number;
  projects: {
    id: string;
    title: string;
    location: string;
    year: string;
    role: string;
    pageNumber: number;
    sourceType: ProjectSourceType;
  }[];
}
