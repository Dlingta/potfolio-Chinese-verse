import { useEffect, useState } from 'react';
import { PdfStudioModal } from './PdfStudioModal';
import './print.css';

/**
 * 调试期快捷入口开关：
 * - true：在页面右下角显示极克制、半透明的 `PDF Studio` 小入口
 * - false：彻底隐藏页面按钮，仅通过快捷键（Alt/Option + Shift + P）或 URL 参数（?pdf=studio）唤起
 */
export const SHOW_PUBLIC_STUDIO_TRIGGER = true;

export function PdfStudioEntry() {
  const [open, setOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('pdf') === 'studio';
  });

  // 快捷键唤起：Alt + Shift + P（Mac 为 Option + Shift + P，使用 e.code === 'KeyP' 兼容 Mac 字符映射）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && (e.code === 'KeyP' || e.key.toLowerCase() === 'p')) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      {SHOW_PUBLIC_STUDIO_TRIGGER && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="创作者专属：多版本求职 PDF 装帧工作台 (Alt/Option + Shift + P)"
          className="pdf-studio-trigger fixed bottom-4 right-4 z-40 px-2.5 py-1 bg-[#E5E9EC]/75 hover:bg-[#32F2EC] text-[#4A5056] hover:text-[#111315] border border-[rgba(17,19,21,0.18)] hover:border-[#111315] backdrop-blur-sm font-mono text-[9.5px] uppercase tracking-[0.1em] opacity-55 hover:opacity-100 transition-all cursor-pointer"
        >
          PDF Studio
        </button>
      )}

      {open && <PdfStudioModal onClose={() => setOpen(false)} />}
    </>
  );
}
