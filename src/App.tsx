/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { Navigation, PageId } from './components/Navigation';
import { HomePage } from './components/HomePage';
import { CuratedWorks } from './components/CuratedWorks';
import { AiLabPage } from './components/AiLabPage';
import { AboutPage } from './components/AboutPage';
import { ContactPage } from './components/ContactPage';
import { Footer } from './components/Footer';
import { ProjectModal } from './components/ProjectModal';
import { STUDIO_EASE } from './components/MotionPrimitives';
import { PdfStudioEntry } from './pdf-studio/PdfStudioEntry';

const VALID_PAGES: PageId[] = ['home', 'spatial', 'ai-lab', 'about', 'contact'];

const PAGE_RULER_META: Record<PageId, string> = {
  home: 'PG. 01 / INDEX',
  spatial: 'PG. 02 / SPATIAL',
  'ai-lab': 'PG. 03 / WORKBENCH',
  about: 'PG. 04 / ABOUT',
  contact: 'PG. 05 / CONTACT',
};

function getPageFromLocation(): PageId {
  const hash = window.location.hash.replace(/^#\/?/, '') as PageId;
  if (VALID_PAGES.includes(hash)) return hash;
  const pathSeg = window.location.pathname.replace(/^\/+|\/+$/g, '') as PageId;
  if (VALID_PAGES.includes(pathSeg)) return pathSeg;
  return 'home';
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(() => getPageFromLocation());
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [pendingAiArtifactId, setPendingAiArtifactId] = useState<string | null>(null);

  useEffect(() => {
    const syncPage = () => {
      setActivePage(getPageFromLocation());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', syncPage);
    window.addEventListener('popstate', syncPage);
    return () => {
      window.removeEventListener('hashchange', syncPage);
      window.removeEventListener('popstate', syncPage);
    };
  }, []);

  const handleNavigate = (page: PageId) => {
    if (page === activePage) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setActivePage(page);
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `${window.location.search}#${page}`);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenAiArtifactFromHome = (artifactId: string) => {
    setPendingAiArtifactId(artifactId);
    handleNavigate('ai-lab');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        id="app-main-site"
        className="relative min-h-screen bg-[#E5E9EC] text-[#111315] font-sans-sc selection:bg-[#32F2EC] selection:text-[#111315] overflow-x-clip"
      >
        {/* 冷银灰纸张极微颗粒纹理 */}
        <div className="fixed inset-0 paper-grain pointer-events-none z-50 opacity-50" />

        {/* 桌面端左侧固定 36px 竖排元信息标尺 */}
        <aside
          aria-label="出版物刊号与坐标标尺"
          className="hidden lg:flex fixed top-0 left-0 bottom-0 w-[36px] z-40 bg-[#E5E9EC] border-r border-[rgba(17,19,21,0.14)] flex-col items-center justify-between py-4 select-none"
        >
          <span
            aria-hidden="true"
            className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 shrink-0"
          />

          <div className="vertical-ruler-text font-mono text-[10px] uppercase tracking-[0.14em] text-[#4A5056] flex items-center gap-6">
            <span>ISSUE 2026 // SHANGHAI · 31°13&apos;N 121°28&apos;E</span>
          </div>

          <div className="vertical-ruler-text font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#111315]">
            {PAGE_RULER_META[activePage]}
          </div>
        </aside>

        {/* 主排版容器（桌面端右侧让出 36px 竖排标尺宽度） */}
        <div className="lg:pl-[36px] min-h-screen flex flex-col">
          {/* 全局 Sticky 顶部导航栏（56px 高，1px 底线） */}
          <Navigation activePage={activePage} onNavigate={handleNavigate} />

          {/* 5 页分流主视口 */}
          <main className="relative z-10 flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePage}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.26, ease: STUDIO_EASE }}
              >
                {activePage === 'home' && (
                  <HomePage
                    onNavigate={handleNavigate}
                    onOpenSpatialProject={(id) => setSelectedProjectId(id)}
                    onOpenAiArtifact={handleOpenAiArtifactFromHome}
                  />
                )}

                {activePage === 'spatial' && (
                  <CuratedWorks
                    onOpenProject={(id) => setSelectedProjectId(id)}
                  />
                )}

                {activePage === 'ai-lab' && (
                  <AiLabPage
                    initialArtifactId={pendingAiArtifactId}
                    onClearInitialArtifact={() => setPendingAiArtifactId(null)}
                  />
                )}

                {activePage === 'about' && (
                  <AboutPage onNavigate={handleNavigate} />
                )}

                {activePage === 'contact' && <ContactPage />}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* 极简出版物版权页脚 */}
          <Footer activePage={activePage} onNavigate={handleNavigate} />
        </div>

        {/* 空间项目全屏档案详情与高清灯箱（完整保留原路由与交互逻辑） */}
        <ProjectModal
          projectId={selectedProjectId}
          onClose={() => setSelectedProjectId(null)}
          onSelectProject={(id) => setSelectedProjectId(id)}
        />
      </div>

      {/* 创作者专属：多版本求职 PDF 作品集装帧工作台（公私隔离，零污染原站） */}
      <PdfStudioEntry />
    </MotionConfig>
  );
}
