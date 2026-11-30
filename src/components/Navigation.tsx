import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ScrollProgressBar, STUDIO_EASE } from './MotionPrimitives';

export type PageId = 'home' | 'spatial' | 'ai-lab' | 'about' | 'contact';

interface NavigationProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

const NAV_ITEMS: { id: PageId; index: string; en: string; zh: string }[] = [
  { id: 'home', index: '01', en: 'INDEX', zh: '首页' },
  { id: 'spatial', index: '02', en: 'SPATIAL', zh: '空间项目' },
  { id: 'ai-lab', index: '03', en: 'WORKBENCH', zh: 'AI 实验台' },
  { id: 'about', index: '04', en: 'ABOUT', zh: '关于' },
  { id: 'contact', index: '05', en: 'CONTACT', zh: '联系' },
];

export function Navigation({ activePage, onNavigate }: NavigationProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleSelect = (page: PageId) => {
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  return (
    <>
      {/* Sticky 顶部导航栏：高 56px，1px 极细底线，零圆角 */}
      <header className="sticky top-0 z-40 h-[56px] w-full bg-[#E5E9EC]/88 backdrop-blur-md border-b border-[rgba(17,19,21,0.14)]">
        <div className="h-full w-full px-5 sm:px-8 lg:px-10 flex items-center justify-between gap-8">
          {/* 左侧：● LI CHENSHU（旁附极小号中文 李晨澍） */}
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="inline-flex items-center gap-2.5 group cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111315]"
            aria-label="LI CHENSHU 李晨澍 首页"
          >
            <span
              aria-hidden="true"
              className="w-[7px] h-[7px] bg-[#111315] group-hover:bg-[#32F2EC] transition-colors shrink-0 inline-block"
            />
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#111315]">
              LI CHENSHU
            </span>
            <span className="font-sans-sc text-[11px] font-light text-[#4A5056] tracking-[0.08em] ml-0.5">
              李晨澍
            </span>
          </button>

          {/* 右侧：INDEX / SPATIAL / WORKBENCH / ABOUT / CONTACT（悬停浮现极淡中文小字提示） */}
          <nav
            aria-label="主导航"
            className="hidden md:flex items-stretch h-full border-l border-[rgba(17,19,21,0.14)]"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`group relative h-full px-5 lg:px-6 flex items-center justify-center border-r border-[rgba(17,19,21,0.14)] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none ${
                    isActive
                      ? 'bg-[#32F2EC] text-[#111315] font-medium'
                      : 'bg-transparent text-[#111315]/75 hover:bg-[#EEF1F3] hover:text-[#111315]'
                  }`}
                >
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] transition-transform duration-200 group-hover:-translate-y-1.5">
                    {item.en}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-[6px] left-1/2 -translate-x-1/2 font-sans-sc text-[9.5px] tracking-[0.06em] whitespace-nowrap transition-opacity duration-200 ${
                      isActive
                        ? 'opacity-70 text-[#111315]'
                        : 'opacity-0 group-hover:opacity-55 text-[#4A5056]'
                    }`}
                  >
                    {item.zh}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* 移动端：极简锐角 MENU 按钮 */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden inline-flex items-center gap-2 px-3.5 py-1.5 border border-[rgba(17,19,21,0.22)] text-[#111315] font-mono text-[10.5px] uppercase tracking-[0.12em] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#32F2EC] transition-colors"
            aria-label="打开导航菜单"
          >
            <span>MENU</span>
          </button>
        </div>

        <ScrollProgressBar />
      </header>

      {/* 移动端全屏冷银灰出版物目录菜单 */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: STUDIO_EASE }}
            className="fixed inset-0 z-50 bg-[#E5E9EC] text-[#111315] flex flex-col justify-between md:hidden"
          >
            <div className="h-[56px] px-5 flex items-center justify-between border-b border-[rgba(17,19,21,0.14)]">
              <div className="flex items-center gap-2.5">
                <span className="w-[7px] h-[7px] bg-[#111315]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.12em]">
                  LI CHENSHU
                </span>
                <span className="font-sans-sc text-[11px] text-[#4A5056]">李晨澍</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-1.5 border border-[rgba(17,19,21,0.22)] font-mono text-[10.5px] uppercase tracking-[0.12em] cursor-pointer"
              >
                CLOSE
              </button>
            </div>

            <nav className="flex-1 flex flex-col justify-center px-6 divide-y divide-[rgba(17,19,21,0.14)] border-y border-[rgba(17,19,21,0.14)] my-8">
              {NAV_ITEMS.map((item, idx) => {
                const isActive = activePage === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04, duration: 0.28, ease: STUDIO_EASE }}
                    onClick={() => handleSelect(item.id)}
                    className={`py-5 px-3 flex items-baseline justify-between text-left cursor-pointer transition-colors ${
                      isActive ? 'bg-[#32F2EC]' : 'hover:bg-[#EEF1F3]'
                    }`}
                  >
                    <div className="flex items-baseline gap-5">
                      <span className="font-mono text-[10.5px] tracking-[0.1em] text-[#4A5056]">
                        {item.index}
                      </span>
                      <span className="font-mono text-2xl uppercase tracking-[0.08em] text-[#111315]">
                        {item.en}
                      </span>
                    </div>
                    <span className="font-serif-sc text-sm font-light text-[#4A5056]">
                      {item.zh}
                    </span>
                  </motion.button>
                );
              })}
            </nav>

            <div className="px-6 pb-6 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-[#4A5056]">
              <span>ISSUE 2026 // SHANGHAI</span>
              <span>31°13&apos;N 121°28&apos;E</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
