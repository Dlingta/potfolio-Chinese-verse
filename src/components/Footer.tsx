import { PageId } from './Navigation';

interface FooterProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

const FOOTER_LINKS: { id: PageId; en: string; zh: string }[] = [
  { id: 'home', en: 'INDEX', zh: '首页' },
  { id: 'spatial', en: 'SPATIAL', zh: '空间项目' },
  { id: 'ai-lab', en: 'WORKBENCH', zh: 'AI 实验台' },
  { id: 'about', en: 'ABOUT', zh: '关于' },
  { id: 'contact', en: 'CONTACT', zh: '联系' },
];

export function Footer({ activePage, onNavigate }: FooterProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[rgba(17,19,21,0.14)] bg-[#E5E9EC] text-[#4A5056]">
      <div className="px-6 sm:px-10 lg:px-12 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-3 mono-label text-[10px]">
          <span className="w-1.5 h-1.5 bg-[#111315] inline-block" />
          <span className="text-[#111315]">© 2026 LI CHENSHU</span>
          <span className="text-[rgba(17,19,21,0.28)]">//</span>
          <span className="font-sans-sc normal-case text-[11px] tracking-[0.06em]">
            李晨澍 · 上海
          </span>
        </div>

        <nav aria-label="页脚索引" className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {FOOTER_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`mono-label text-[10px] transition-colors cursor-pointer whitespace-nowrap px-1.5 py-0.5 ${
                activePage === item.id
                  ? 'bg-[#32F2EC] text-[#111315]'
                  : 'text-[#4A5056] hover:text-[#111315]'
              }`}
            >
              {item.en}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={scrollToTop}
          className="mono-label text-[10px] text-[#111315] border border-[rgba(17,19,21,0.2)] px-3 py-1 hover:bg-[#32F2EC] transition-colors cursor-pointer whitespace-nowrap"
          aria-label="回到顶部"
        >
          TOP ↑
        </button>
      </div>
    </footer>
  );
}
