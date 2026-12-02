import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PageId } from './Navigation';
import { EditorialTypewriter, Reveal } from './MotionPrimitives';
import { CjkText } from './CjkText';
import { assetUrl } from '../utils/assetUrl';
import { CONTACT_CONFIG } from '../data/aiLabData';

interface AboutPageProps {
  onNavigate: (page: PageId) => void;
}

const ABOUT_SECTIONS = [
  { id: 'about-statement', index: '01', label: '个人自述' },
  { id: 'about-methodology', index: '02', label: '我会这样做' },
  { id: 'about-timeline', index: '03', label: '履历与教育' },
  { id: 'about-capabilities', index: '04', label: '核心能力' },
] as const;

type AboutSectionId = (typeof ABOUT_SECTIONS)[number]['id'];

const METHODOLOGY_SLICES = [
  {
    index: '01',
    en: 'TRANSLATE ANXIETY',
    titleLines: ['转译焦虑，', '而非照单全收'],
    body: '甲方的需求表往往写满指标与焦虑——要引流、要打卡、要高级、要省钱。我的工作不是机械堆砌视觉元素，而是听懂语言背后的真实困境，将其转译为清晰可执行的空间策略与动线逻辑。',
  },
  {
    index: '02',
    en: 'CONCRETE EMPATHY',
    titleLines: ['具象共情，', '拒绝抽象自嗨'],
    body: '比起只写在策展前言里的晦涩概念，我更在意一个普通路人经过广场时是否愿意停下脚步、推开一扇门或拍下一张有情绪的照片。用有温度的尺度、光影与互动卸下防备，共鸣才会自然发生。',
  },
  {
    index: '03',
    en: 'RESPECT REALITY',
    titleLines: ['尊重现实的粗糙，', '守住落地底线'],
    body: '图纸上的线条很轻，现场的钢材、预算、消防与工期很重。真正的控制力是在充满妥协的施工现场，守住最核心的空间体验不被稀释，让作品按期、安全、高完成度地走到开幕那一天。',
  },
];

const CAPABILITY_MATRIX = [
  {
    index: '01',
    en: 'SPATIAL STRATEGY',
    title: '空间策略与商业策划',
    desc: '深入商业体、文旅地标与品牌语境，完成从前期场地诊断、竞标策略架构到空间叙事策划的完整前置定义，以高胜率提案赢得关键决策共识。',
    points: ['竞标策略与提案叙事', '商业动线与客流转化规划', '在地文化转译与公共艺术策划'],
  },
  {
    index: '02',
    en: 'FULL DELIVERY',
    title: '全流程统筹与落地交付',
    desc: '统筹 10–20 人建筑、结构、多媒体交互与施工制作跨专业团队，打通概念深化、工厂打样、现场吊装与开幕运维，确保高难度非标装置稳健落地。',
    points: ['跨专业团队与供应商统筹', '非标结构与材质工艺把控', '工期、成本与现场安全治理'],
  },
  {
    index: '03',
    en: 'HUMAN EXPERIENCE',
    title: '以人为本的体验设计',
    desc: '拒绝冰冷符号堆砌，从真实人视尺度、停留心理与群体互动切入，在商业广场、美术馆白盒子与快闪零售之间构建松弛、自然且有记忆点的体验场域。',
    points: ['参与式公共互动装置设计', '美术馆级展陈与多感官叙事', '品牌快闪与线下零售空间原型'],
  },
  {
    index: '04',
    en: 'AI PROTOTYPING',
    title: 'AI 驱动的实用原型构建',
    desc: '将建筑师的系统思维与当下 AI 工具链结合，亲手设计并构建面向空间工作流与日常生活的轻量化数字原型，用最小摩擦的工具解决真实痛点。',
    points: ['空间工作流效率工具研发', 'WebXR / AR 现场尺度原型验证', 'AI 多模态交互与个人产品实验'],
  },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  const [activeSection, setActiveSection] = useState<AboutSectionId>('about-statement');

  useEffect(() => {
    const handleScroll = () => {
      const scrollBottom = window.innerHeight + window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight - scrollBottom < 80) {
        setActiveSection('about-capabilities');
        return;
      }

      const threshold = 150;
      let current: AboutSectionId = 'about-statement';
      for (const sec of ABOUT_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= threshold) {
          current = sec.id;
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id: AboutSectionId) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#E5E9EC] text-[#111315]">
      {/* 顶部紧凑子导航栏（固定在 56px 主导航下方，1px 细线，零圆角） */}
      <div className="sticky top-[56px] z-30 border-b border-[rgba(17,19,21,0.14)] bg-[#E5E9EC]/95 backdrop-blur-md">
        <div className="px-4 sm:px-10 lg:px-12 h-[42px] flex items-center justify-between gap-4">
          <div className="hidden md:inline-flex items-center gap-2 mono-label text-[10px] text-[#4A5056] shrink-0">
            <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/35 inline-block shrink-0" />
            <span>关于 // ABOUT INDEX</span>
          </div>

          <nav
            aria-label="关于页面目录导航"
            className="flex items-center h-full overflow-x-auto no-scrollbar w-full md:w-auto md:justify-end"
          >
            <div className="flex items-center h-full divide-x divide-[rgba(17,19,21,0.12)] border-x border-[rgba(17,19,21,0.12)]">
              {ABOUT_SECTIONS.map((sec) => {
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`h-full px-3 sm:px-4 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#32F2EC] text-[#111315] font-medium'
                        : 'bg-transparent text-[#4A5056] hover:bg-[#FFFFFF] hover:text-[#111315]'
                    }`}
                  >
                    <span className="font-mono text-[10px] tracking-[0.08em] opacity-80">
                      {sec.index}
                    </span>
                    <span className="font-sans-sc text-[11.5px] tracking-[0.04em]">
                      {sec.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>

      {/* 1. 开篇自述 + 建筑感单色肖像（1px 网格分割，零圆角） */}
      <section
        id="about-statement"
        className="scroll-mt-[100px] grid grid-cols-1 lg:grid-cols-12 border-b border-[rgba(17,19,21,0.14)] monograph-grid-light"
      >
        <Reveal className="lg:col-span-7 min-w-0 overflow-hidden p-6 sm:p-10 lg:p-12 xl:p-16 lg:border-r border-[rgba(17,19,21,0.14)] flex flex-col justify-between gap-10">
          <div className="space-y-8 min-w-0">
            <div className="mono-label text-[#4A5056]">
              SECTION 01 // STATEMENT
            </div>

            {/* 严格按逗号两行断行 + 顺序打字动效，流体字号确保 1024px–1920px 全屏绝不溢出右栏 */}
            <h1 className="font-serif-sc font-extralight text-[clamp(24px,3vw,48px)] leading-[1.28] tracking-[0.04em] text-[#111315]">
              <EditorialTypewriter
                lines={['是天马行空的艺术家，', '也是务实的局中操盘手。']}
                charDelayMs={115}
                holdMs={3400}
                loop={true}
              />
            </h1>

            <div className="space-y-5 pt-6 border-t border-[rgba(17,19,21,0.14)] max-w-[580px]">
              <p className="monograph-prose text-[#111315]/80">
                <CjkText
                  text="我是李晨澍，常驻上海，拥有中央美术学院与伦敦大学学院巴特莱特建筑学院（UCL Bartlett）建筑教育背景。过去五年，我以设计总监与合伙人身份，带领跨专业团队完成了 20 余个商业地标装置、美术馆展陈与品牌快闪空间的从零到一落地。"
                  minTailChars={5}
                />
              </p>
              <p className="monograph-prose text-[#111315]/80">
                <CjkText
                  text="我始终相信，好的设计既需要建筑师对空间结构与美学的长期定力，更需要对商业现实、施工工艺与普通人真实情绪的体察。从 70 米高的户外镜面不锈钢滑梯，到 6 英寸手机屏幕里的轻量 AI 小工具，变的是媒介尺度，不变的是用克制而真诚的设计去解决真问题。"
                  minTailChars={5}
                />
              </p>
              <p className="monograph-prose text-[#111315]/80">
                <CjkText
                  text="我对新的工作机会、跨学科团队协作、品牌与商业空间共创，以及空间与 AI 交叉领域的有趣项目始终保持开放。"
                  minTailChars={5}
                />
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-[rgba(17,19,21,0.14)] flex flex-wrap items-center justify-between gap-4 mono-label text-[10px] text-[#4A5056]">
            <span>CAFA · B.ARCH / UCL BARTLETT · M.ARCH</span>
            <span>SHANGHAI · 31°13&apos;N 121°28&apos;E</span>
          </div>
        </Reveal>

        <Reveal
          delay={0.08}
          className="lg:col-span-5 p-6 sm:p-10 lg:p-12 bg-[#DCE2E6]/65 flex items-center justify-center"
        >
          <div className="relative aspect-[4/5] w-full max-w-[440px] overflow-hidden border border-[rgba(17,19,21,0.2)] bg-[#CBD2D8] group">
            <div className="w-full h-full scale-[1.18] origin-[49%_86%]">
              <img
                src={assetUrl(CONTACT_CONFIG.portraitImage)}
                alt="李晨澍肖像"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-[49%_50%] grayscale contrast-[1.06] group-hover:grayscale-[25%] transition-all duration-700"
              />
            </div>

            {/* 右侧极细荧光青边线点缀 */}
            <div
              aria-hidden="true"
              className="absolute top-0 right-0 bottom-0 w-[5px] bg-[#32F2EC]/85 mix-blend-multiply"
            />

            {/* 纯白锐角展签切片 */}
            <div className="absolute bottom-4 left-4 right-5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] p-4">
              <div className="flex items-center justify-between mono-label text-[9.5px] text-[#4A5056] pb-2 mb-2 border-b border-[rgba(17,19,21,0.12)]">
                <span>PORTRAIT // PLATE 00</span>
                <span className="w-2 h-2 bg-[#32F2EC]" />
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-serif-sc font-light text-[16px] text-[#111315]">
                  李晨澍 · Li Chenshu
                </span>
                <span className="mono-label text-[10px] text-[#4A5056]">SHANGHAI</span>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 2. 3 个操盘方法论切片（1px 纵线分割） */}
      <section
        id="about-methodology"
        className="scroll-mt-[100px] border-b border-[rgba(17,19,21,0.14)] bg-[#EEF1F3]"
      >
        <div className="px-6 sm:px-10 lg:px-12 py-8 sm:py-10 border-b border-[rgba(17,19,21,0.14)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="mono-label text-[#4A5056]">SECTION 02 // METHODOLOGY</div>
            <h2 className="font-serif-sc font-extralight text-[28px] sm:text-[36px] text-[#111315] leading-snug">
              <EditorialTypewriter
                lines={['我会这样做……']}
                charDelayMs={150}
                holdMs={2800}
                loop={true}
              />
            </h2>
          </div>
          <span className="mono-label text-[10px] text-[#4A5056]">
            03 OPERATING PRINCIPLES
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[rgba(17,19,21,0.14)]">
          {METHODOLOGY_SLICES.map((item, idx) => (
            <Reveal
              key={item.index}
              delay={idx * 0.05}
              className="min-w-0 p-6 sm:p-10 lg:p-10 xl:p-12 space-y-5 hover:bg-[#FFFFFF] transition-colors"
            >
              <div className="flex items-center justify-between mono-label text-[10px] text-[#4A5056]">
                <span className="px-1.5 py-0.5 bg-[#32F2EC] text-[#111315] font-medium">
                  {item.index}
                </span>
                <span>{item.en}</span>
              </div>
              {/* 逢逗号两行排版，干净利落绝无孤字 */}
              <h3 className="font-serif-sc font-light text-[20px] sm:text-[22px] xl:text-[25px] text-[#111315] leading-[1.38]">
                {item.titleLines.map((line) => (
                  <span key={line} className="block whitespace-nowrap">
                    {line}
                  </span>
                ))}
              </h3>
              <p className="monograph-prose text-[#4A5056]">
                <CjkText text={item.body} minTailChars={5} />
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3. 两栏履历与教育时间线（出版物目录账本式 1px 网格） */}
      <section
        id="about-timeline"
        className="scroll-mt-[100px] grid grid-cols-1 lg:grid-cols-2 border-b border-[rgba(17,19,21,0.14)] bg-[#E5E9EC] divide-y lg:divide-y-0 lg:divide-x divide-[rgba(17,19,21,0.14)]"
      >
        {/* 左栏：职业履历 */}
        <Reveal className="p-6 sm:p-10 lg:p-14 space-y-8">
          <div className="border-b border-[rgba(17,19,21,0.14)] pb-4 flex items-baseline justify-between">
            <h2 className="font-serif-sc font-extralight text-[26px] sm:text-[32px] text-[#111315]">
              职业履历
            </h2>
            <span className="mono-label text-[10px] text-[#4A5056]">03.1 // EXPERIENCE</span>
          </div>

          <div className="divide-y divide-[rgba(17,19,21,0.12)]">
            <div className="py-6 first:pt-0 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif-sc font-light text-[20px] text-[#111315]">
                  设计总监 / 合伙人
                </h3>
                <span className="px-2 py-0.5 bg-[#32F2EC] font-mono text-[10.5px] text-[#111315]">
                  2021 — 至今
                </span>
              </div>
              <div className="font-sans-sc text-[12px] text-[#4A5056]">
                <CjkText text="上海 · 空间策展与新媒体建筑实践" />
              </div>
              <p className="monograph-prose text-[#111315]/78 pt-1">
                <CjkText
                  text="主导商业公共艺术地标、美术馆特展与品牌体验空间的策略提案、设计研发与全流程交付，保持 80% 招投标中标率，长期统筹 10–20 人跨专业设计与施工团队，落地 20+ 重点项目。"
                  minTailChars={5}
                />
              </p>
            </div>

            <div className="py-6 last:pb-0 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif-sc font-light text-[20px] text-[#111315]">
                  <CjkText text="空间主创设计师 · 新媒体建筑实践" />
                </h3>
                <span className="font-mono text-[11px] text-[#4A5056]">2019 — 2021</span>
              </div>
              <div className="font-sans-sc text-[12px] text-[#4A5056]">
                <CjkText text="上海 / 伦敦 · 跨学科空间与交互装置" />
              </div>
              <p className="monograph-prose text-[#111315]/78 pt-1">
                <CjkText
                  text="深耕参数化形态、动态光学材质与沉浸式展览空间设计，参与多项国际品牌快闪、时装周特展及城市级夜经济公共装置创作。"
                  minTailChars={5}
                />
              </p>
            </div>
          </div>
        </Reveal>

        {/* 右栏：教育背景 */}
        <Reveal delay={0.08} className="p-6 sm:p-10 lg:p-14 space-y-8 bg-[#DCE2E6]/45">
          <div className="border-b border-[rgba(17,19,21,0.14)] pb-4 flex items-baseline justify-between">
            <h2 className="font-serif-sc font-extralight text-[26px] sm:text-[32px] text-[#111315]">
              教育背景
            </h2>
            <span className="mono-label text-[10px] text-[#4A5056]">03.2 // EDUCATION</span>
          </div>

          <div className="divide-y divide-[rgba(17,19,21,0.12)]">
            <div className="py-6 first:pt-0 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-serif-sc font-light text-[20px] text-[#111315] leading-[1.35]">
                  <span className="block font-mono text-[13px] tracking-[0.06em] text-[#4A5056] mb-1">
                    UCL Bartlett
                  </span>
                  <span className="block">
                    <CjkText text="伦敦大学学院巴特莱特建筑学院" minTailChars={5} />
                  </span>
                </h3>
                <span className="px-2 py-1 bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] font-sans-sc text-[11px] leading-none text-[#111315] shrink-0 mt-0.5">
                  建筑学硕士
                </span>
              </div>
              <div className="font-sans-sc text-[12px] text-[#4A5056]">
                <CjkText text="伦敦 · 建筑学与实验空间研究" />
              </div>
              <p className="monograph-prose text-[#111315]/78 pt-1">
                <CjkText
                  text="接受先锋建筑叙事、参数化形态生成与跨媒介空间实验的系统训练，建立了连接概念想象与构造逻辑的双重视野。"
                  minTailChars={5}
                />
              </p>
            </div>

            <div className="py-6 last:pb-0 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif-sc font-light text-[20px] text-[#111315]">
                  中央美术学院（CAFA）
                </h3>
                <span className="px-2 py-0.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] font-sans-sc text-[11px] leading-none text-[#111315]">
                  建筑学学士
                </span>
              </div>
              <div className="font-sans-sc text-[12px] text-[#4A5056]">
                北京 · 建筑学院
              </div>
              <p className="monograph-prose text-[#111315]/78 pt-1">
                <CjkText
                  text="扎实的美术学院造形素养与建筑构造基础，塑造了对空间比例、材质温度与公共审美感知的敏锐判断。"
                  minTailChars={5}
                />
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 4. 2×2 核心能力矩阵 */}
      <section
        id="about-capabilities"
        className="scroll-mt-[100px] border-b border-[rgba(17,19,21,0.14)] bg-[#E5E9EC]"
      >
        <div className="px-6 sm:px-10 lg:px-12 py-8 sm:py-10 border-b border-[rgba(17,19,21,0.14)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="mono-label text-[#4A5056]">SECTION 04 // CAPABILITY MATRIX 2×2</div>
            <h2 className="font-serif-sc font-extralight text-[28px] sm:text-[36px] text-[#111315] leading-snug">
              <CjkText text="核心能力与协作方式" />
            </h2>
          </div>
          <span className="mono-label text-[10px] text-[#4A5056]">
            OPEN COLLABORATION SCOPE
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {CAPABILITY_MATRIX.map((cap, idx) => (
            <Reveal
              key={cap.index}
              delay={idx * 0.05}
              className={`p-6 sm:p-10 lg:p-12 space-y-5 bg-[#E5E9EC] hover:bg-[#FFFFFF] transition-colors border-b border-[rgba(17,19,21,0.14)] ${
                idx % 2 === 1 ? 'md:border-l' : ''
              } ${idx >= 2 ? 'md:border-b-0' : ''}`}
            >
              <div className="flex items-center justify-between mono-label text-[10px] text-[#4A5056]">
                <span>{cap.index} // {cap.en}</span>
                <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/25" />
              </div>
              <h3 className="font-serif-sc font-light text-[22px] sm:text-[26px] text-[#111315]">
                <CjkText text={cap.title} />
              </h3>
              <p className="monograph-prose text-[#4A5056]">
                <CjkText text={cap.desc} minTailChars={5} />
              </p>
              <ul className="pt-4 border-t border-[rgba(17,19,21,0.12)] space-y-2 font-sans-sc text-[12.5px] text-[#111315]/82">
                {cap.points.map((pt) => (
                  <li key={pt} className="flex items-center gap-2.5">
                    <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/35 shrink-0" />
                    <span><CjkText text={pt} /></span>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 5. 底部自然引导至联系页（绝无孤字/孤标点） */}
      <Reveal className="bg-[#EEF1F3] px-6 sm:px-10 lg:px-14 py-16 sm:py-24">
        <div className="max-w-[1360px] flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 min-w-0">
            <div className="mono-label text-[10px] text-[#4A5056]">NEXT STEP // DIALOGUE</div>
            <p className="font-serif-sc font-extralight text-[22px] sm:text-[26px] xl:text-[30px] text-[#111315] leading-[1.38]">
              <span className="hidden xl:inline whitespace-nowrap">
                想聊聊具体的项目、团队角色或跨界实验？
              </span>
              <span className="xl:hidden block">
                <CjkText text="想聊聊具体的项目、团队角色或跨界实验？" minTailChars={5} />
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="inline-flex items-center justify-center gap-3 px-7 py-4 bg-[#32F2EC] hover:bg-[#111315] text-[#111315] hover:text-[#32F2EC] border border-[#111315] mono-label text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>START A CONVERSATION · 前往联系</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </Reveal>
    </div>
  );
}
