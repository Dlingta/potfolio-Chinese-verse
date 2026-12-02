import scheduleCover from '../assets/images/ai_schedule_tool_1795876608283.jpg';
import arCover from '../assets/images/ai_ar_calibrator_1795876610264.jpg';
import petalCover from '../assets/images/ai_petal_breath_1795876611659.jpg';
import babyPlanetCover from '../assets/images/ai_baby_planet_1795876610776.jpg';

export type AiCategoryKey = 'workflow' | 'empathy';

export interface AiScreenshot {
  /** 截图路径：后续可直接替换为 '/media/ai-lab/xxx.png' */
  url: string;
  /** 截图中文说明 */
  caption: string;
  /** 画面比例标注 */
  ratio: '16:9' | '9:16';
}

export interface AiArtifact {
  id: string;
  index: string;
  name: string;
  subtitle: string;
  category: AiCategoryKey;
  categoryLabel: string;
  orientation: 'landscape' | 'portrait';
  aspectLabel: string;
  /** 桌面端静态陈列微倾角度（单位 deg），悬停时自动扶正至 0deg */
  tiltDeg: number;
  /** 悬停时整页背景大柔光晕（blur-140px）的气质渐变色 */
  auraColor: string;
  auraSecondary?: string;
  accentHex: string;
  oneLiner: string;
  /**
   * 媒体资源路径配置区（方便后续直接替换为你的真实 MP4 与截图）
   * - videoUrl: 填入 '/media/ai-lab/demo-01.mp4' 即可自动开启静音循环播放；留空则展示高质感静态封面与演示占位
   * - coverImage: 首页双展厅轮播 & 实验台主画框首图
   * - screenshots: 抽屉左侧底部 3 张精选截图缩略胶片条
   */
  media: {
    coverImage: string;
    videoUrl: string | null;
    videoPlaceholderHint: string;
    screenshots: AiScreenshot[];
  };
  /** 策展人检视台（Specimen Drawer）右侧深度叙事 */
  dossier: {
    origin: string;
    painPoint: string;
    highlights: string[];
    stack: string;
    status: string;
  };
  /** 在线体验外链（留空则在抽屉内提示“内测 / 演示版本准备中”并仍可交互反馈） */
  liveUrl: string | null;
  liveLabel: string;
}

export const AI_ARTIFACTS: AiArtifact[] = [
  {
    id: 'schedule-tool-v2',
    index: '01',
    name: '项目排期小工具 V2.0',
    subtitle: '16:9 提案级排期生成器 · 空间设计团队的极简甘特协同标尺',
    category: 'workflow',
    categoryLabel: '空间工作流',
    orientation: 'landscape',
    aspectLabel: '16:9',
    tiltDeg: 0,
    auraColor: 'rgba(50, 242, 236, 0.14)',
    auraSecondary: 'rgba(17, 19, 21, 0.06)',
    accentHex: '#32F2EC',
    oneLiner: '把动辄几十列的复杂 Excel 排期表，压缩成一眼看清生死节点的空间统筹标尺。',
    media: {
      coverImage: scheduleCover,
      // 替换为真实 MP4 路径示例：'/media/ai-lab/schedule-v2-demo.mp4'
      videoUrl: null,
      videoPlaceholderHint: '可于 src/data/aiLabData.ts 配置 videoUrl 替换 16:9 实录演示 MP4',
      screenshots: [
        {
          url: scheduleCover,
          caption: '01 · 主时间轴与红色今日标尺线，一目了然掌控提案至开幕全节点',
          ratio: '16:9',
        },
        {
          url: scheduleCover,
          caption: '02 · 一键顺延联动机制：上游甲方延期时自动重算工厂制作与进场窗口',
          ratio: '16:9',
        },
        {
          url: scheduleCover,
          caption: '03 · 高清甘特图一键导出，直接贴入周报与甲方沟通群零排版摩擦',
          ratio: '16:9',
        },
      ],
    },
    dossier: {
      origin: '过去五年带队落地 20+ 商业空间项目，每次临近开幕前最消耗心力的不是设计本身，而是反复手动修改 Excel 排期表、对齐甲方审批与工厂加工的连锁延期。市面上重型项目管理软件学习成本太高，设计师和施工方根本不愿意打开。',
      painPoint: '传统表格一旦某个前置节点延后两天，后续十几条进场、吊装、消防验收排期全部要手工逐行重涂；而重型 SaaS 工具在微信群高频沟通的中国项目现场水土不服。',
      highlights: [
        '纯网页即开即用，零注册门槛，用自然语言输入或拖拽即可生成结构化空间排期甘特图。',
        '内置空间工程特有阶段模板（概念提案 / 深化施工图 / 工厂打样 / 现场搭建 / 调试开幕），支持前置延期自动联动顺延。',
        '底部与今日锚点采用建筑制图标尺视觉，一键导出高清晰长图，直接发给甲方与施工队即可对齐共识。',
      ],
      stack: 'React · TypeScript · 自然语言解析 · Canvas 导出',
      status: '工作室内部高频自用 · V2.0 迭代版',
    },
    liveUrl: 'https://schedule-tool.demo.local',
    liveLabel: '在线体验',
  },
  {
    id: 'scale-ar-calibrator',
    index: '02',
    name: '尺度原型 · AR 1:1 校准仪',
    subtitle: '移动端实景体量预演工具 · 把三维体块按真实米制放进现场',
    category: 'workflow',
    categoryLabel: '空间工作流',
    orientation: 'portrait',
    aspectLabel: '9:16',
    tiltDeg: 1.5,
    auraColor: 'rgba(50, 242, 236, 0.16)',
    auraSecondary: 'rgba(17, 19, 21, 0.08)',
    accentHex: '#32F2EC',
    oneLiner: '站在空荡荡的广场或展厅里，用手机镜头 1:1 校验 3 米与 8 米的真实压迫感。',
    media: {
      coverImage: arCover,
      // 替换为真实 MP4 路径示例：'/media/ai-lab/ar-calibrator-demo.mp4'
      videoUrl: null,
      videoPlaceholderHint: '可于 src/data/aiLabData.ts 配置 videoUrl 替换 9:16 AR 现场录屏 MP4',
      screenshots: [
        {
          url: arCover,
          caption: '01 · 美术馆庭院实景 1:1 线框投影，实时校准构筑物长宽高与人视关系',
          ratio: '9:16',
        },
        {
          url: arCover,
          caption: '02 · 红色取景折角与米制标尺叠层，现场踏勘即刻截屏归档',
          ratio: '9:16',
        },
        {
          url: arCover,
          caption: '03 · 支持导入轻量化体块参数，与甲方站在现场同步确认尺度共识',
          ratio: '9:16',
        },
      ],
    },
    dossier: {
      origin: '效果图永远有广角滤镜的欺骗性。很多装置在电脑屏幕里看着刚好，到了真实中庭却显得局促或挡住消防通道。在前期踏勘阶段，我迫切需要一把“装在口袋里的 1:1 空间尺度校准仪”。',
      painPoint: '现场勘察时，团队往往只能靠拉卷尺加口头比划向甲方描述“大概这么宽、那么高”，容易导致方案落地后产生巨大的心理尺度落差。',
      highlights: [
        '打开手机即可在真实地面锚定 1:1 等比例建筑线框与标准体块，精确标出长、宽、高与视线轴线。',
        '保留建筑测绘仪般的克制界面：无多余装饰，仅以锋利红取景折角与实时米制读数突出空间边界。',
        '支持在踏勘现场绕行 360° 审视人行通道净宽与仰角压迫感，随手截屏即可作为深化设计依据。',
      ],
      stack: 'WebXR / ARKit · Three.js · 实时空间尺度标定',
      status: '空间踏勘实验原型 · V1.4',
    },
    liveUrl: 'https://ar-calibrator.demo.local',
    liveLabel: '在线体验',
  },
  {
    id: 'petal-breath',
    index: '03',
    name: '花息 · PetalBreath',
    subtitle: '去医疗化的呼吸与盆底肌陪伴应用 · 水彩花瓣吐纳节律',
    category: 'empathy',
    categoryLabel: '日常共情',
    orientation: 'portrait',
    aspectLabel: '9:16',
    tiltDeg: -2,
    auraColor: 'rgba(143, 169, 152, 0.24)',
    auraSecondary: 'rgba(143, 169, 152, 0.08)',
    accentHex: '#6F8B78',
    oneLiner: '去掉打卡、积分与语音说教，只留一朵随呼吸缓慢舒展与收拢的水彩花瓣。',
    media: {
      coverImage: petalCover,
      // 替换为真实 MP4 路径示例：'/media/ai-lab/petal-breath-demo.mp4'
      videoUrl: null,
      videoPlaceholderHint: '可于 src/data/aiLabData.ts 配置 videoUrl 替换 9:16 呼吸动效实录 MP4',
      screenshots: [
        {
          url: petalCover,
          caption: '01 · 鼠尾草绿水彩肌理与棉纸质感，随 4-7-8 呼吸节律缓慢绽放',
          ratio: '9:16',
        },
        {
          url: petalCover,
          caption: '02 · 极静无字模式：不设倒计时焦虑，闭眼或微睁皆可感知光晕吐纳',
          ratio: '9:16',
        },
        {
          url: petalCover,
          caption: '03 · 根据当下情绪微调呼吸节奏曲线，一分钟温柔卸下高压状态',
          ratio: '9:16',
        },
      ],
    },
    dossier: {
      origin: '市面上的冥想和减压应用大多充满反直觉的焦虑感——弹窗会员、连续打卡天数、课程进度条和略显做作的播音腔引导。我只想做一个打开就能立刻安静下来、像看一幅水彩画呼吸的微小工具。',
      painPoint: '高压工作间隙真正需要的不是“完成一节 15 分钟冥想任务”，而是无负担、无说教、能在 60 秒内让心率缓下来的具象感官锚点。',
      highlights: [
        '以传统水彩晕染与鼠尾草绿呼吸光晕替代冰冷的几何圆圈，视觉触感温和松弛。',
        '零账号体系、零打卡压迫、零冗余按钮，轻触屏幕即刻进入吸气—屏息—呼气的有机节律。',
        '将空间策展中“用柔和氛围卸下防备”的理念压缩进 6 英寸屏幕，证明好体验无需喧哗。',
      ],
      stack: 'Shader 水彩模拟 · Web Audio 柔音合成 · 触觉震动节律',
      status: '日常自用疗愈造物 · V1.2',
    },
    liveUrl: 'https://petal-breath.demo.local',
    liveLabel: '在线体验',
  },
  {
    id: 'baby-planet-diary',
    index: '04',
    name: '登陆手帐 · Baby Planet Diary',
    subtitle: '绘本风 AI 育儿与手写识别手帐 · 深夜喂养纸条的温柔收纳',
    category: 'empathy',
    categoryLabel: '日常共情',
    orientation: 'portrait',
    aspectLabel: '9:16',
    tiltDeg: 2,
    auraColor: 'rgba(66, 98, 178, 0.16)',
    auraSecondary: 'rgba(50, 242, 236, 0.10)',
    accentHex: '#3B5EA8',
    oneLiner: '尊重深夜手写纸条的真实习惯，拍张照就让 AI 帮你把零碎喂养记录整理成星轨手帐。',
    media: {
      coverImage: babyPlanetCover,
      // 替换为真实 MP4 路径示例：'/media/ai-lab/baby-planet-demo.mp4'
      videoUrl: null,
      videoPlaceholderHint: '可于 src/data/aiLabData.ts 配置 videoUrl 替换 9:16 纸条识别实录 MP4',
      screenshots: [
        {
          url: babyPlanetCover,
          caption: '01 · 午夜星空轨道视图：把零碎的睡眠与喂养时刻绘成温柔的星球日记',
          ratio: '9:16',
        },
        {
          url: babyPlanetCover,
          caption: '02 · AI 视觉识字：随手拍摄纸质手写喂养条，自动结构化提取时间与奶量',
          ratio: '9:16',
        },
        {
          url: babyPlanetCover,
          caption: '03 · 告别凌晨三点戳刺眼表单的摩擦，兼顾长辈纸笔习惯与数字化归档',
          ratio: '9:16',
        },
      ],
    },
    dossier: {
      origin: '新手爸妈与家中长辈在凌晨三点照顾新生儿时，根本不可能每次都解锁手机、忍着强光在繁琐的育儿 App 里点选五六级表单；大家最真实的习惯，依然是在床头本子上随手划几笔“03:15 奶 90ml”。',
      painPoint: '现有育儿工具强迫用户改变最顺手的生活习惯去迎合软件表单，而纯纸质记录又难以统计每日总量与作息规律。',
      highlights: [
        '首创「尊重纸笔」交互流：白天或夜间照旧用纸笔随手记录，闲暇时随手一拍，AI 视觉识字自动精准解析时间、奶量、睡眠与备注。',
        '深蓝星空低蓝光夜间视觉，深夜打开不刺眼，同时把琐碎数据转化成治愈的“星球登陆手帐”供日后珍藏。',
        '完美弥合长辈“习惯写纸条”与年轻人“需要看规律”之间的家庭协作摩擦。',
      ],
      stack: '多模态 AI 视觉识字 · 结构化时间轴 · 低蓝光星空主题',
      status: '真实家庭场景共创 · V1.6',
    },
    liveUrl: 'https://baby-planet.demo.local',
    liveLabel: '在线体验',
  },
];

/**
 * 全站联系方式集中配置（方便后续一键替换为真实邮箱、微信号、二维码图片与领英主页）
 */
export const CONTACT_CONFIG = {
  city: '坐标上海',
  availability: '欢迎探讨新的工作机会与跨界合作',
  email: 'lcs9512@qq.com',
  wechatId: 'lcs19951226',
  /** 个人肖像照片路径（全站首页、关于页、联系名片统一同步显示，随时可替换） */
  portraitImage: '/assets/aistudio/_____2026-11-09_121956_814_a698295c.jpg',
  /** 替换为真实微信二维码图片路径，如 '/assets/wechat-qr.png'；留空则显示极简二维码预留位 */
  wechatQrImage: null as string | null,
  linkedinUrl: 'https://www.linkedin.com/',
  linkedinLabel: 'linkedin.com/in/lichenshu',
};
