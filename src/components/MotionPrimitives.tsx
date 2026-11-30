import { useEffect, useRef, useState, ReactNode } from 'react';
import {
  motion,
  useScroll,
  useSpring,
  useInView,
  useReducedMotion,
  animate,
} from 'motion/react';

export const STUDIO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * 顶部 1.5px 极细阅读进度标尺（荧光青）
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="absolute bottom-[-1px] left-0 right-0 h-[1.5px] origin-left bg-[#32F2EC] pointer-events-none z-20"
    />
  );
}

/**
 * 出版物视口淡入包装器
 */
interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export function Reveal({ children, className = '', delay = 0, y = 16 }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: STUDIO_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * 独立出版物顺序打字动效：
 * - 严格按传入的 lines 数组断行（逗号处自动断行，零孤字）
 * - 用隐形占位副本锁死版面高度，循环播放期间绝不引起任何版面抖动
 * - 顺序逐字敲出 → 停顿留白 → 轻退或重播，保持温和呼吸感
 */
interface EditorialTypewriterProps {
  lines: string[];
  className?: string;
  charDelayMs?: number;
  holdMs?: number;
  loop?: boolean;
}

export function EditorialTypewriter({
  lines,
  className = '',
  charDelayMs = 155,
  holdMs = 2400,
  loop = true,
}: EditorialTypewriterProps) {
  const prefersReducedMotion = useReducedMotion();
  const linesKey = lines.join('\n');
  const totalChars = lines.reduce((acc, line) => acc + line.length, 0);
  const [visibleCount, setVisibleCount] = useState<number>(
    prefersReducedMotion ? totalChars : 0
  );
  const [phase, setPhase] = useState<'typing' | 'holding' | 'clearing'>('typing');

  useEffect(() => {
    if (prefersReducedMotion) {
      setVisibleCount(totalChars);
      return;
    }
    setVisibleCount(0);
    setPhase('typing');
  }, [linesKey, totalChars, prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion) return;

    let timer: number | undefined;

    if (phase === 'typing') {
      if (visibleCount < totalChars) {
        // 遇到中文逗号/句号稍作停顿，更有朗读呼吸感
        const flat = lines.join('');
        const prevChar = visibleCount > 0 ? flat[visibleCount - 1] : '';
        const extraPause = prevChar === '，' || prevChar === '。' ? 220 : 0;
        timer = window.setTimeout(() => {
          setVisibleCount((c) => c + 1);
        }, charDelayMs + extraPause);
      } else {
        setPhase('holding');
      }
    } else if (phase === 'holding') {
      if (!loop) return;
      timer = window.setTimeout(() => {
        setPhase('clearing');
      }, holdMs);
    } else if (phase === 'clearing') {
      if (visibleCount > 0) {
        timer = window.setTimeout(() => {
          setVisibleCount((c) => Math.max(0, c - 1));
        }, 48);
      } else {
        timer = window.setTimeout(() => {
          setPhase('typing');
        }, 380);
      }
    }

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [phase, visibleCount, totalChars, lines, charDelayMs, holdMs, loop, prefersReducedMotion]);

  // 根据当前可见字数拆分到对应行，确保每行严格按预设断点渲染
  let remaining = prefersReducedMotion ? totalChars : visibleCount;
  const renderedLines = lines.map((line) => {
    const take = Math.max(0, Math.min(line.length, remaining));
    remaining -= take;
    return line.slice(0, take);
  });

  // 计算光标应当跟随在哪一行
  let cursorLineIdx = 0;
  let accum = 0;
  for (let i = 0; i < lines.length; i++) {
    const lineEnd = accum + lines[i].length;
    if (visibleCount <= lineEnd || i === lines.length - 1) {
      cursorLineIdx = i;
      break;
    }
    accum = lineEnd;
  }

  return (
    <span className={`relative inline-block ${className}`} aria-label={lines.join('')}>
      {/* 隐形占位层：锁定精确宽高，避免打字过程产生任何跳动 */}
      <span aria-hidden="true" className="invisible select-none block">
        {lines.map((line, idx) => (
          <span key={idx} className="block whitespace-nowrap">
            {line}
          </span>
        ))}
      </span>

      {/* 实际顺序打字渲染层 */}
      <span aria-hidden="true" className="absolute inset-0 block">
        {renderedLines.map((text, idx) => (
          <span key={idx} className="block whitespace-nowrap">
            {text}
            {!prefersReducedMotion && idx === cursorLineIdx && (
              <span className="inline-block w-[3px] h-[0.78em] ml-1.5 align-[-0.06em] bg-[#32F2EC] border-r border-[#111315]/40 animate-cursor-blink" />
            )}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * 首次滑入视口时自动滚动递增，完成后永久固定（支持 20+ / 80% / 10–20 / 5 YRS 等格式）
 */
interface CountUpValueProps {
  value: string;
}

export function CountUpValue({ value }: CountUpValueProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.35 });
  const prefersReducedMotion = useReducedMotion();

  // 解析单数字（如 20+, 80%, 5 YRS）或区间双数字（如 10–20）
  const rangeMatch = value.match(/^(\d+)([–-])(\d+)(.*)$/);
  const singleMatch = !rangeMatch ? value.match(/^(\d+)(.*)$/) : null;

  const [display, setDisplay] = useState<string>(() => {
    if (prefersReducedMotion) return value;
    if (rangeMatch) return `0${rangeMatch[2]}0${rangeMatch[4]}`;
    if (singleMatch) return `0${singleMatch[2]}`;
    return value;
  });

  useEffect(() => {
    if (!isInView) return;
    if (prefersReducedMotion) {
      setDisplay(value);
      return;
    }

    if (rangeMatch) {
      const startTarget = parseInt(rangeMatch[1], 10);
      const sep = rangeMatch[2];
      const endTarget = parseInt(rangeMatch[3], 10);
      const suffix = rangeMatch[4];

      const controls = animate(0, 1, {
        duration: 1.35,
        ease: STUDIO_EASE,
        onUpdate: (progress) => {
          const curStart = Math.round(startTarget * progress);
          const curEnd = Math.round(endTarget * progress);
          setDisplay(`${curStart}${sep}${curEnd}${suffix}`);
        },
        onComplete: () => {
          setDisplay(value);
        },
      });
      return () => controls.stop();
    }

    if (singleMatch) {
      const target = parseInt(singleMatch[1], 10);
      const suffix = singleMatch[2];
      const controls = animate(0, target, {
        duration: 1.25,
        ease: STUDIO_EASE,
        onUpdate: (latest) => {
          setDisplay(`${Math.round(latest)}${suffix}`);
        },
        onComplete: () => {
          setDisplay(value);
        },
      });
      return () => controls.stop();
    }
  }, [isInView, value, prefersReducedMotion]);

  return (
    <span ref={ref} className="tabular-nums">
      {display}
    </span>
  );
}
