import React from 'react';

const TRAILING_PUNCT_RE = /[。！？，、；：」』）"'.?!…—~]/;
const OPENING_PUNCT_RE = /[「『（("《【]/;
const ASCII_TOKEN_RE = /[A-Za-z0-9._-]/;

/**
 * 将中文句子末尾的若干字符与标点锁定为不可折行整体，
 * 从根本上杜绝任何字号、任何屏幕宽度下的“单字孤行”与“标点孤行”。
 */
export function splitNoOrphan(text: string, minTailChars = 4): { prefix: string; tail: string } {
  const trimmed = text.trimEnd();
  if (!trimmed) {
    return { prefix: '', tail: '' };
  }

  const chars = Array.from(trimmed);
  if (chars.length <= minTailChars + 2) {
    return { prefix: '', tail: trimmed };
  }

  let idx = chars.length - 1;

  // 1. 先跨过末尾全部标点符号（如 。」 ）
  while (idx > 0 && TRAILING_PUNCT_RE.test(chars[idx])) {
    idx -= 1;
  }

  // 2. 向前回溯至少 minTailChars 个正文字符，确保末行饱满不孤单
  let counted = 0;
  while (idx > 0 && counted < minTailChars) {
    if (chars[idx] !== ' ') {
      counted += 1;
    }
    if (counted < minTailChars) {
      idx -= 1;
    }
  }

  // 3. 若刚好落在英文单词/数字中间，回退到该词起始处
  while (idx > 0 && ASCII_TOKEN_RE.test(chars[idx]) && ASCII_TOKEN_RE.test(chars[idx - 1])) {
    idx -= 1;
  }

  // 4. 若前一个字符是左引号/左括号，一并收入尾部，避免左引号孤悬上一行尾
  while (idx > 0 && OPENING_PUNCT_RE.test(chars[idx - 1])) {
    idx -= 1;
  }

  // 5. 若剩余前缀太短（<= 2 字），直接整体锁定
  if (idx <= 2) {
    return { prefix: '', tail: trimmed };
  }

  return {
    prefix: chars.slice(0, idx).join(''),
    tail: chars.slice(idx).join(''),
  };
}

interface CjkTextProps {
  text: string;
  minTailChars?: number;
  className?: string;
}

export function CjkText({ text, minTailChars = 4, className }: CjkTextProps) {
  const { prefix, tail } = splitNoOrphan(text, minTailChars);
  if (!prefix) {
    return <span className={`whitespace-nowrap ${className ?? ''}`}>{tail}</span>;
  }
  return (
    <span className={className}>
      {prefix}
      <span className="whitespace-nowrap">{tail}</span>
    </span>
  );
}
